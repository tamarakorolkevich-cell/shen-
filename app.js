'use strict';
{
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const isHan = (c) => /\p{Script=Han}/u.test(c);
const ymd = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const today = () => ymd(new Date());
const DAY = 864e5, uid = () => Math.random().toString(36).slice(2, 10).padEnd(8, '0');
const avg = (a) => (a && a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null);
const plural = (n, a, b, c) => (n % 10 === 1 && n % 100 !== 11 ? a : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? b : c);
const UA = navigator.userAgent, IOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1), ANDROID = /Android/.test(UA), MAC = /Macintosh/.test(UA) && !IOS, WIN = /Windows/.test(UA), EDGE = /Edg\//.test(UA);
const SEED = [
['你好，很高兴认识你。','Привет, рад познакомиться.','Знакомство'],['我叫安娜，我是俄罗斯人。','Меня зовут Анна, я из России.','Знакомство'],['你会说俄语吗？','Ты говоришь по-русски?','Знакомство'],['你周末有空吗？','Ты свободен на выходных?','Знакомство'],
['我在学习汉语。','Я учу китайский.','Учёба'],['请再说一遍。','Повторите, пожалуйста.','Учёба'],['请说慢一点。','Говорите помедленнее, пожалуйста.','Учёба'],['这个用汉语怎么说？','Как это сказать по-китайски?','Учёба'],['我听不懂。','Я не понимаю на слух.','Учёба'],
['这个多少钱？','Сколько это стоит?','Покупки'],['太贵了，便宜一点吧。','Слишком дорого, сделайте подешевле.','Покупки'],['我要一杯咖啡，不要糖。','Мне чашку кофе без сахара.','Покупки'],['可以刷卡吗？','Можно оплатить картой?','Покупки'],
['洗手间在哪儿？','Где туалет?','Город'],['地铁站怎么走？','Как пройти к станции метро?','Город'],['请带我去这个地址。','Отвезите меня по этому адресу.','Город'],['我想预订一个房间。','Я хочу забронировать номер.','Город'],
['今天天气怎么样？','Какая сегодня погода?','Время'],['明天下午三点见。','Увидимся завтра в три часа дня.','Время'],
['我对这个很感兴趣。','Мне это очень интересно.','Вежливость'],['没问题，我马上来。','Без проблем, сейчас приду.','Вежливость'],['不好意思，我迟到了。','Извините, я опоздал.','Вежливость'],['祝你生日快乐！','С днём рождения!','Вежливость'],['一路平安！','Счастливого пути!','Вежливость']];

const mk = (h, ru, tag) => ({ id: uid(), h, ru, tag: tag || 'Мои', ease: 2.5, int: 0, due: 0, reps: 0, sc: [] });
const fresh = () => ({ cards: SEED.map((a) => mk(...a)), days: {}, recent: [], set: {}, upd: 0 });
let S = null;
try { S = JSON.parse(localStorage.getItem('shen-state') || 'null'); } catch {}
if (!S || !Array.isArray(S.cards)) S = fresh();
const norm = () => { S.set = Object.assign({ mode: 'repeat', voice: '', rate: 1, myrec: !(IOS || ANDROID) }, S.set || {}); S.days = S.days || {}; S.recent = S.recent || []; };
norm();
let saveT = 0, persisted = false;
function save() {
  S.upd = Date.now(); clearTimeout(saveT);
  saveT = setTimeout(() => {
    try { localStorage.setItem('shen-state', JSON.stringify(S)); } catch { toast('Не удалось сохранить: память браузера переполнена.'); }
    if (!persisted && navigator.storage && navigator.storage.persist) { persisted = true; navigator.storage.persist().catch(() => {}); }
  }, 300);
}
addEventListener('pagehide', () => { try { localStorage.setItem('shen-state', JSON.stringify(S)); } catch {} });

/* ---------- пиньинь и сравнение ---------- */
const PP = () => window.pinyinPro;
const pyLine = (h) => { try { return PP() ? PP().pinyin(h) : ''; } catch { return ''; } };
function sylls(h) {
  const cj = [...h].filter(isHan); if (!cj.length) return [];
  let nums = [], marks = [];
  try { if (PP()) { nums = PP().pinyin(cj.join(''), { toneType: 'num', type: 'array' }); marks = PP().pinyin(cj.join(''), { type: 'array' }); } } catch {}
  return cj.map((c, i) => { const m = /^([a-zü]+?)([0-5])?$/.exec(nums[i] || ''); return { c, b: m ? m[1] : c, t: m ? (m[2] || '0').replace('5', '0') : '?', m: marks[i] || '' }; });
}
function parseLatin(s) {
  const TM = { '\u0304': '1', '\u0301': '2', '\u030C': '3', '\u0300': '4' };
  s = s.toLowerCase().normalize('NFD').replace(/u\u0308/g, 'ü').replace(/u:/g, 'ü').replace(/v/g, 'ü');
  return (s.match(/[a-zü\u0300\u0301\u0304\u030C]+[0-5]?/g) || []).map((tok) => {
    let t = '?'; tok.replace(/[\u0300\u0301\u0304\u030C]/g, (x) => { t = TM[x]; return ''; });
    const d = /([0-5])$/.exec(tok); if (d) t = d[1].replace('5', '0');
    return { c: '', b: tok.replace(/[\u0300\u0301\u0304\u030C0-5]/g, ''), t, m: tok.normalize('NFC') };
  });
}
function align(T, H) {
  const n = T.length, m = H.length, D = [];
  for (let i = 0; i <= n; i++) { D[i] = []; for (let j = 0; j <= m; j++) D[i][j] = i && j ? 0 : i + j; }
  const sub = (i, j) => (T[i - 1].b === H[j - 1].b ? 0 : 1);
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + sub(i, j));
  const map = Array(n).fill(-1), extra = []; let i = n, j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && D[i][j] === D[i - 1][j - 1] + sub(i, j)) { map[i - 1] = j - 1; i--; j--; }
    else if (i > 0 && D[i][j] === D[i - 1][j] + 1) i--;
    else { extra.push(j - 1); j--; }
  }
  return { map, extra };
}

/* ---------- записи носителей: IndexedDB ---------- */
let idb = null;
const openDB = () => idb || (idb = new Promise((ok, no) => { const r = indexedDB.open('shen', 1); r.onupgradeneeded = () => r.result.createObjectStore('audio'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }));
async function idbDo(mode, fn) { const d = await openDB(); return new Promise((ok, no) => { const t = d.transaction('audio', mode), st = t.objectStore('audio'), r = fn(st); t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); }); }
const getBlob = (id) => idbDo('readonly', (s) => s.get(id)).catch(() => null);
const putBlob = (id, b) => idbDo('readwrite', (s) => s.put(b, id));
const delBlob = (id) => idbDo('readwrite', (s) => s.delete(id)).catch(() => {});
const allBlobs = () => idbDo('readonly', (s) => s.getAllKeys()).then(async (keys) => { const out = {}; for (const k of keys || []) out[k] = await getBlob(k); return out; }).catch(() => ({}));

/* ---------- голос ---------- */
let voices = [], player = null, curUtter = null, interacted = false;
const userAudio = new Map();
function vScore(v) {
  const n = v.name;
  let s = 0;
  if (/Natural|Neural/i.test(n)) s += 12;
  if (/Online/i.test(n)) s += 3;
  if (/Premium|Enhanced|улучш|Siri/i.test(n)) s += 9;
  if (/Google/i.test(n)) s += 6;
  if (/Xiaoxiao|Xiaoyi|Yunxi|Yunjian|Yunyang|Xiaochen|Xiaohan|Xiaomo|Xiaorui|Xiaoshuang|Xiaoxuan|Xiaoyan|Xiaozhen|Yunfeng|Yunhao|Yunze/i.test(n)) s += 2;
  if (/Lilian|Tingting|Meijia|Yu-shu|Shasha|Lili|Han/i.test(n)) s += 2;
  if (/Huihui|Kangkang|Yaoyao/i.test(n)) s -= 6;
  if (/eSpeak|espeak/i.test(n)) s -= 20;
  if (!v.localService) s += 1;
  return s;
}
const vName = (v) => v.name.replace(/^Microsoft\s+/, '').replace(/\s*[-–(]\s*Chinese.*$/i, '').replace(/\s*\(Natural\)/i, ' (Natural)').trim();
function loadVoices() {
  try { voices = speechSynthesis.getVoices().filter((v) => /^(zh|cmn)/i.test(v.lang) && !/HK|TW|yue|MO/i.test(v.lang)).sort((a, b) => vScore(b) - vScore(a)); } catch { voices = []; }
  renderVoices();
}
const curVoice = () => voices.find((v) => v.voiceURI === S.set.voice) || voices[0] || null;
function voiceTip() {
  const best = voices[0] ? vScore(voices[0]) : -99;
  if (best >= 9) return '';
  if (IOS) return '<b>Как включить хороший голос на iPhone/iPad</b>Настройки → Универсальный доступ → Устный контент → Голоса → Китайский (Китай) → скачайте «Лилиан» или «Тинтин (улучшенный)». Затем перезагрузите эту страницу.';
  if (MAC) return '<b>Как включить хороший голос на Mac</b>Системные настройки → Универсальный доступ → Устный контент → Системный голос → Управление голосами → Китайский (Китай) → скачайте «Lilian (Premium)» или «Tingting (Enhanced)». Либо откройте сайт в браузере Microsoft Edge — там есть естественный голос Xiaoxiao.';
  if (ANDROID) return EDGE ? '' : '<b>Самый живой голос на Android</b>Откройте сайт в браузере Microsoft Edge — в нём есть бесплатные естественные голоса Xiaoxiao и Yunxi. В Chrome: Настройки телефона → Специальные возможности → Синтез речи → Google → Установить голосовые данные → Китайский (Китай).';
  if (WIN && !EDGE) return '<b>Самый живой голос на Windows</b>Откройте этот сайт в браузере Microsoft Edge (он уже есть в Windows): там бесплатно доступны естественные голоса Xiaoxiao и Yunxi — почти как живой человек.';
  if (!voices.length) return '<b>Китайских голосов не найдено</b>Откройте сайт в Microsoft Edge или Google Chrome.';
  return '<b>Совет</b>Самые естественные голоса — в браузере Microsoft Edge (Xiaoxiao, Yunxi).';
}
function renderVoices() {
  const sel = $('#v-sel'); if (!sel) return;
  const good = voices.filter((v) => vScore(v) >= 5), rest = voices.filter((v) => vScore(v) < 5), c = curVoice();
  const opt = (v) => `<option value="${esc(v.voiceURI)}"${c && v.voiceURI === c.voiceURI ? ' selected' : ''}>${esc(vName(v))}</option>`;
  sel.innerHTML = voices.length ? (good.length ? `<optgroup label="Естественные">${good.map(opt).join('')}</optgroup>` : '') + (rest.length ? `<optgroup label="${good.length ? 'Другие (хуже)' : 'Доступные'}">${rest.map(opt).join('')}</optgroup>` : '') : '<option>Китайских голосов нет</option>';
  $('#v-name').textContent = c ? vName(c) : 'не найден';
  $('#v-rate').value = S.set.rate; $('#v-rv').textContent = (+S.set.rate).toFixed(2) + '×';
  $('#v-myrec').checked = !!S.set.myrec;
  $('#v-tip').innerHTML = voiceTip();
}
if ('speechSynthesis' in window) { loadVoices(); speechSynthesis.addEventListener ? speechSynthesis.addEventListener('voiceschanged', loadVoices) : (speechSynthesis.onvoiceschanged = loadVoices); setTimeout(loadVoices, 1200); }
const stopAll = () => { try { speechSynthesis.cancel(); } catch {} try { player && player.pause(); } catch {} };
function play(url, rate) { stopAll(); player = new Audio(url); player.playbackRate = rate; player.preservesPitch = true; return player.play().catch(() => toast('Нажмите «Слушать», чтобы включить звук.')); }
function say(text, slow) {
  return new Promise((done) => {
    const v = curVoice();
    if (!('speechSynthesis' in window) || !v) { toast('В этом браузере нет китайского голоса. Откройте сайт в Edge, Chrome или Safari.'); return done(); }
    stopAll();
    const u = new SpeechSynthesisUtterance(text); curUtter = u;
    u.voice = v; u.lang = v.lang; u.rate = (slow ? 0.6 : 0.95) * S.set.rate; u.pitch = 1;
    u.onend = u.onerror = () => { if (curUtter === u) curUtter = null; done(); };
    setTimeout(() => { speechSynthesis.speak(u); try { speechSynthesis.resume(); } catch {} }, 40);
  });
}
async function speakCard(c, slow) {
  if (!c) return;
  if (c.au) {
    let url = userAudio.get(c.id);
    if (!url) { const b = await getBlob(c.id); if (b) { url = URL.createObjectURL(b); userAudio.set(c.id, url); } }
    if (url) { await play(url, slow ? 0.75 : +S.set.rate); return new Promise((ok) => { player.onended = player.onerror = ok; }); }
  }
  return say(c.h, slow);
}
async function putAudio(c, file) {
  if (!/^audio\//.test(file.type) && !/\.(mp3|m4a|wav|ogg|aac|opus|webm)$/i.test(file.name)) { toast(`«${file.name}» — не аудиофайл.`); return false; }
  if (file.size > 2e6) { toast(`«${file.name}» больше 2 МБ — обрежьте до одной фразы.`); return false; }
  try { await putBlob(c.id, file); } catch { toast('Не удалось сохранить запись в браузере.'); return false; }
  if (userAudio.has(c.id)) { URL.revokeObjectURL(userAudio.get(c.id)); userAudio.delete(c.id); }
  c.au = true; save(); return true;
}
$('#v-sel').onchange = (e) => { S.set.voice = e.target.value; save(); renderVoices(); say('你好，我们开始练习吧。'); };
$('#v-test').onclick = () => say(cur ? cur.h : '你好，我们开始练习吧。');
$('#v-rate').oninput = (e) => { S.set.rate = +e.target.value; $('#v-rv').textContent = S.set.rate.toFixed(2) + '×'; };
$('#v-rate').onchange = () => save();
$('#v-myrec').onchange = (e) => { S.set.myrec = e.target.checked; save(); };

/* ---------- распознавание речи браузера ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null, myRec = '';
const SR_ERR = { 'not-allowed': 'Разрешите доступ к микрофону: значок замка в адресной строке → Микрофон → Разрешить.', 'service-not-allowed': 'Браузер запретил распознавание речи. Попробуйте Chrome, Edge или Safari.', 'no-speech': 'Ничего не услышано — говорите громче и ближе к микрофону.', 'audio-capture': 'Микрофон не найден.', network: 'Распознавание речи в этом браузере работает через интернет — проверьте соединение.', 'language-not-supported': 'Браузер не поддерживает распознавание китайского. Попробуйте Chrome или Edge.' };
async function startRec(btn, onState) {
  if (rec) { try { rec.r.stop(); } catch {} return; }
  if (!SR) { toast('В этом браузере нет распознавания речи. Откройте сайт в Chrome, Edge или Safari — или напечатайте ответ.'); return; }
  stopAll();
  const st = { alts: [], live: '' }; rec = st;
  // параллельная запись своего голоса для сравнения (по желанию)
  if (S.set.myrec && navigator.mediaDevices && window.MediaRecorder) {
    try {
      st.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'].find((m) => MediaRecorder.isTypeSupported(m)) || '';
      const chunks = []; st.mr = new MediaRecorder(st.stream, mime ? { mimeType: mime } : undefined);
      st.mr.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      st.mr.onstop = () => { st.stream.getTracks().forEach((t) => t.stop()); if (chunks.length) { if (myRec) URL.revokeObjectURL(myRec); myRec = URL.createObjectURL(new Blob(chunks, { type: (st.mr.mimeType || 'audio/webm').split(';')[0] })); if (res) renderTrain(); } };
      st.mr.start();
    } catch { st.mr = null; }
  }
  if (rec !== st) return;
  const r = new SR(); st.r = r;
  r.lang = 'zh-CN'; r.interimResults = true; r.continuous = false; r.maxAlternatives = 3;
  r.onresult = (e) => {
    let fin = [], live = '';
    for (const x of e.results) { if (x.isFinal) fin.push([...x].map((a) => a.transcript)); else live += x[0].transcript; }
    if (fin.length) st.alts = [0, 1, 2].map((k) => fin.map((alts) => alts[k] || alts[0]).join('')).filter((t, i, a) => t && a.indexOf(t) === i);
    st.live = (st.alts[0] || '') + live; onState('live', st.live);
  };
  r.onerror = (e) => { st.err = e.error; };
  r.onend = () => {
    rec = null; btn.classList.remove('on'); try { st.mr && st.mr.state === 'recording' && st.mr.stop(); } catch { }
    const alts = st.alts.length ? st.alts : st.live ? [st.live] : [];
    if (alts.length) onState('done', alts);
    else { onState('idle'); if (st.err !== 'aborted') toast(SR_ERR[st.err] || (st.err ? 'Ошибка распознавания: ' + st.err : 'Ничего не услышано — попробуйте ещё раз.')); }
  };
  try { r.start(); btn.classList.add('on'); onState('start'); } catch { rec = null; toast('Не удалось включить микрофон.'); }
}

/* ---------- тост ---------- */
let tT = 0;
function toast(msg, act, fn) {
  const t = $('#toast'); t.innerHTML = '<span></span>'; t.firstChild.textContent = msg;
  if (act) { const b = document.createElement('button'); b.textContent = act; b.onclick = () => { fn(); t.classList.remove('on'); }; t.appendChild(b); }
  t.classList.add('on'); clearTimeout(tT); tT = setTimeout(() => t.classList.remove('on'), act ? 7000 : 4500);
}

/* ---------- тренировка ---------- */
let cur = null, revealed = false, res = null, lastId = '';
const MODES = { repeat: 'Видите фразу и слушаете диктора, затем нажимаете микрофон и повторяете вслух. Каждый слог и тон сверяется отдельно. Пробел — включить микрофон.', recall: 'Видите только перевод — вспомните и скажите фразу по-китайски. Клетки подскажут число слогов. Так тренируется именно речь, а не узнавание.', listen: 'Фраза звучит без текста. Повторите услышанное вслух — проверяется слуховая память, — затем откроется текст.' };
const dueList = () => { const n = Date.now(); return S.cards.filter((c) => c.due <= n).sort((a, b) => a.due - b.due); };
function next() {
  const d = dueList();
  if (!S.cards.length) cur = null;
  else if (d.length) cur = d.find((c) => c.id !== lastId) || d[0];
  else { const pool = S.cards.filter((c) => c.id !== lastId); pool.sort((a, b) => (avg(a.sc) ?? -1) - (avg(b.sc) ?? -1)); cur = pool[Math.floor(Math.random() * Math.min(6, pool.length))] || S.cards[0]; }
  pick(cur);
}
function pick(c) {
  cur = c; lastId = c ? c.id : ''; revealed = S.set.mode === 'repeat'; res = null;
  if (myRec) { URL.revokeObjectURL(myRec); myRec = ''; }
  renderTrain(); if (c && interacted && S.set.mode !== 'recall') speakCard(c);
}
function gridHTML(c) {
  const sy = sylls(c.h); let k = 0;
  const chars = [...c.h.replace(/[。！？!?.…\s]+$/u, '')];
  return chars.map((ch) => {
    if (!isHan(ch)) return revealed ? `<span class="pn">${esc(ch)}</span>` : '';
    const s = sy[k] || { m: '' }, r = res && res.items[k]; k++;
    let note = ''; if (r && r.st === 'miss') note = 'пропущен'; else if (r && r.st !== 'ok') note = (r.h.c || '') + ' ' + (r.h.m || r.h.b);
    return `<span class="cell ${r ? r.st : ''}"><b>${revealed ? esc(s.m) : ''}</b><span class="sq">${revealed ? esc(ch) : ''}</span><i>${esc(note)}</i></span>`;
  }).join('');
}
const sugGrade = () => (!res ? -1 : res.score >= 97 ? 2 : res.score >= 75 ? 1 : 0);
function newInt(c, g) { if (g === 0) return 0; const b = c.int || 0; if (!b) return g === 1 ? 0.5 : g === 2 ? 1 : 3; return b * (g === 1 ? 1.2 : g === 2 ? c.ease : c.ease * 1.35); }
function ivText(c, g) { const d = newInt(c, g); if (!d) return 'через 3 мин'; if (d < 1) return 'через 12 ч'; const r = Math.round(d); return 'через ' + r + ' ' + plural(r, 'день', 'дня', 'дней'); }
const TONE_TIPS = { '1': '1-й тон — высокий и ровный, как долгое «а-а-а» на одной ноте.', '2': '2-й тон — восходящий, как удивлённое «да?».', '3': '3-й тон — низкий, голос проседает вниз (перед другим 3-м тоном становится 2-м).', '4': '4-й тон — резкий падающий, как категоричное «нет!».', '0': 'Лёгкий тон — коротко и без ударения.' };
function tipsHTML() {
  if (!res) return '';
  const tones = [...new Set(res.items.filter((x) => x.st === 'tone').map((x) => x.t))].filter((t) => TONE_TIPS[t]);
  return tones.length ? `<ul class="small" style="margin:10px 0 0;padding-left:20px">${tones.map((t) => `<li>${TONE_TIPS[t]}</li>`).join('')}</ul>` : '';
}
function renderTrain() {
  document.querySelectorAll('#modes button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.m === S.set.mode));
  $('#modehelp').textContent = MODES[S.set.mode];
  const dn = dueList().length; $('#due').textContent = dn ? `К повторению сейчас: ${dn}` : 'Всё повторено — свободная практика';
  const el = $('#card');
  if (!cur) { el.innerHTML = '<p>В колоде нет фраз. Добавьте их во вкладке «Мои фразы».</p>'; return; }
  const showRu = S.set.mode !== 'listen' || revealed, g = sugGrade(), items = res ? res.items : [], cnt = (st) => items.filter((x) => x.st === st).length;
  el.innerHTML = `<p class="prompt">${showRu ? esc(cur.ru) : 'Слушайте и повторите'}</p>
  <div class="grid" aria-label="Фраза">${gridHTML(cur)}</div>
  <div class="row">
    <button id="t-play"><svg class="i"><use href="#i-play"/></svg>Слушать</button>
    <button id="t-slow"><svg class="i"><use href="#i-play"/></svg>Медленно</button>
    ${SR ? `<button class="mic${rec ? ' on' : ''}" id="t-mic" aria-label="Сказать вслух"><svg class="i"><use href="#i-mic"/></svg></button>` : ''}
    ${revealed ? '' : '<button id="t-show"><svg class="i"><use href="#i-eye"/></svg>Показать ответ</button>'}
    <button id="t-next" style="margin-left:auto">Пропустить<svg class="i"><use href="#i-next"/></svg></button>
  </div>
  ${SR ? '' : '<p class="nosr">В этом браузере нет распознавания речи. Откройте сайт в Chrome, Edge или Safari — или напечатайте ответ ниже.</p>'}
  <p class="live hz" id="t-live" aria-live="polite"></p>
  <form class="type" id="t-type"><input id="t-in" class="hz" placeholder="Без микрофона: 你好 или ni3 hao3" autocomplete="off" aria-label="Ответ текстом"><button type="submit">Проверить</button></form>
  ${res ? `<div class="res"><div><div class="score" style="color:${res.score >= 90 ? 'var(--ok)' : res.score >= 60 ? 'var(--tone)' : 'var(--red)'}">${res.score}%</div><div class="mute small">точность</div></div>
    <div><div class="legend"><span style="--c:var(--ok)">верно ${cnt('ok')}</span><span style="--c:var(--tone)">тон ${cnt('tone')}</span><span style="--c:var(--red)">ошибка ${cnt('bad') + cnt('miss')}</span></div>
    <p style="margin:8px 0 0">Распознано: <span class="hz">${esc(res.heard)}</span>${res.extra.length ? ` <span class="mute small">· лишнее: ${esc(res.extra.map((x) => x.c || x.m).join(' '))}</span>` : ''}</p>
    ${tipsHTML()}
    ${myRec ? '<div class="row" style="margin-top:10px"><button id="t-mine"><svg class="i"><use href="#i-play"/></svg>Моя запись</button><button id="t-cmp">Сравнить: диктор → я</button></div>' : ''}
    </div></div>` : ''}
  <div class="grades" role="group" aria-label="Оценка">${['Снова', 'Трудно', 'Хорошо', 'Легко'].map((t, i) => `<button data-g="${i}" class="${i === g ? 'sug' : ''}">${t}<small>${ivText(cur, i)}</small></button>`).join('')}</div>`;
  $('#t-play').onclick = () => speakCard(cur); $('#t-slow').onclick = () => speakCard(cur, true);
  if ($('#t-mic')) $('#t-mic').onclick = (e) => micTrain(e.currentTarget);
  if ($('#t-show')) $('#t-show').onclick = () => { revealed = true; renderTrain(); speakCard(cur); };
  $('#t-next').onclick = next;
  $('#t-type').onsubmit = (e) => { e.preventDefault(); evaluate([$('#t-in').value]); };
  if ($('#t-mine')) $('#t-mine').onclick = () => play(myRec, 1);
  if ($('#t-cmp')) $('#t-cmp').onclick = async () => { await speakCard(cur); setTimeout(() => play(myRec, 1), 400); };
  el.querySelectorAll('[data-g]').forEach((b) => (b.onclick = () => grade(+b.dataset.g)));
}
function micTrain(btn) {
  interacted = true;
  startRec(btn, (state, v) => {
    const l = $('#t-live'); if (!l) return;
    if (state === 'start') l.textContent = 'Говорите…';
    else if (state === 'live') l.textContent = v;
    else if (state === 'done') evaluate(v);
    else l.textContent = '';
  });
}
function grade(g) {
  const c = cur, n = Date.now(), d = newInt(c, g);
  if (g === 0) { c.ease = Math.max(1.3, c.ease - 0.2); c.int = 0; c.due = n + 180e3; }
  else { if (g === 1) c.ease = Math.max(1.3, c.ease - 0.15); if (g === 3) c.ease += 0.15; c.int = d; c.due = n + d * DAY; }
  c.reps++; save(); next();
}
function score(heard) {
  const T = sylls(cur.h), hh = [...heard].filter(isHan).join(''), H = hh ? sylls(hh) : parseLatin(heard);
  if (!H.length) return null;
  const { map, extra } = align(T, H);
  const items = T.map((s, i) => {
    const j = map[i]; if (j < 0) return { ...s, st: 'miss' };
    const h = H[j];
    if (h.c && h.c === s.c) return { ...s, st: 'ok', h };
    if (h.b === s.b) return { ...s, st: h.t === '?' || h.t === s.t ? 'ok' : 'tone', h };
    return { ...s, st: 'bad', h };
  });
  let sc = items.reduce((a, x) => a + (x.st === 'ok' ? 1 : x.st === 'tone' ? 0.5 : 0), 0) / Math.max(1, T.length);
  sc = Math.max(0, sc - extra.length * 0.05);
  return { items, score: Math.round(sc * 100), heard, extra: extra.map((j) => H[j]) };
}
function evaluate(alts) {
  interacted = true;
  const list = alts.map((t) => (t || '').trim()).filter(Boolean);
  if (!list.length) { toast('Ничего не распознано — попробуйте ещё раз.'); return; }
  // из вариантов, которые предложил распознаватель, берём самый близкий к эталону
  const best = list.map(score).filter(Boolean).sort((a, b) => b.score - a.score)[0];
  if (!best) { toast('Нужны иероглифы или пиньинь, например: ni3 hao3'); return; }
  res = best; revealed = true;
  cur.sc = [...(cur.sc || []), res.score].slice(-10); const d = today(); S.days[d] = (S.days[d] || 0) + 1; S.recent = [...S.recent, res.score].slice(-50);
  save(); renderTrain();
}
$('#modes').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; interacted = true; S.set.mode = b.dataset.m; save(); pick(cur); };
document.addEventListener('keydown', (e) => {
  if (e.code !== 'Space' || !$('#v-train').classList.contains('on') || /INPUT|TEXTAREA|SELECT|BUTTON|SUMMARY/.test(document.activeElement.tagName)) return;
  e.preventDefault(); const b = $('#t-mic'); if (b) micTrain(b);
});

/* ---------- фразы ---------- */
let tagF = '', undo = null, recFor = '';
const hkey = (s) => [...s].filter(isHan).join('');
function renderPhrases() {
  const q = $('#q').value.trim().toLowerCase(), tags = [...new Set(S.cards.map((c) => c.tag))];
  $('#tags').innerHTML = ['', ...tags].map((t) => `<button data-t="${esc(t)}" aria-pressed="${t === tagF}">${t ? esc(t) : 'Все'}</button>`).join('');
  $('#taglist').innerHTML = tags.map((t) => `<option value="${esc(t)}">`).join('');
  const L = S.cards.filter((c) => (!tagF || c.tag === tagF) && (!q || (c.h + ' ' + c.ru + ' ' + pyLine(c.h)).toLowerCase().includes(q)));
  $('#cnt').textContent = `${L.length} из ${S.cards.length}`;
  $('#plist').innerHTML = L.length ? L.slice(0, 400).map((c) => { const a = avg(c.sc); return `<div class="it"><div><div class="hz">${esc(c.h)}</div><div class="py">${esc(pyLine(c.h))}</div><div>${esc(c.ru)}</div></div>
    <div title="Средняя точность"><div class="meter"><i style="width:${a ?? 0}%"></i></div><div class="mute small">${a == null ? 'не тренировали' : a + '%'}</div></div>
    <div class="act"><button data-play="${c.id}" aria-label="Слушать"><svg class="i"><use href="#i-play"/></svg></button><button data-rec="${c.id}" title="Прикрепить запись носителя">${c.au ? '<svg class="i"><use href="#i-check"/></svg>Своя запись' : 'Запись'}</button><button data-tr="${c.id}">Тренировать</button><button data-del="${c.id}" aria-label="Удалить"><svg class="i"><use href="#i-trash"/></svg></button></div></div>`; }).join('') : '<p class="mute">Ничего не найдено.</p>';
}
$('#q').oninput = renderPhrases;
$('#tags').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; tagF = b.dataset.t; renderPhrases(); };
$('#plist').onclick = (e) => {
  const b = e.target.closest('button'); if (!b) return; interacted = true; const d = b.dataset;
  if (d.play) speakCard(S.cards.find((x) => x.id === d.play));
  if (d.rec) {
    const c = S.cards.find((x) => x.id === d.rec);
    if (c && c.au) { toast('У фразы есть своя запись', 'Удалить запись', () => { delBlob(c.id); c.au = false; userAudio.delete(c.id); save(); renderPhrases(); }); }
    recFor = d.rec; $('#recfile').click();
  }
  if (d.tr) { location.hash = 'train'; pick(S.cards.find((x) => x.id === d.tr)); }
  if (d.del) {
    const i = S.cards.findIndex((x) => x.id === d.del); if (i < 0) return;
    undo = { c: S.cards[i], i }; S.cards.splice(i, 1); save(); renderPhrases();
    toast('Фраза удалена', 'Вернуть', () => { if (undo) { S.cards.splice(undo.i, 0, undo.c); undo = null; save(); renderPhrases(); } });
  }
};
$('#recfile').onchange = async (e) => { const f = e.target.files[0], c = S.cards.find((x) => x.id === recFor); e.target.value = ''; if (f && c && await putAudio(c, f)) { renderPhrases(); toast('Запись прикреплена — теперь фраза звучит голосом носителя'); } };
$('#bulkau').onchange = async (e) => {
  let n = 0; const miss = [];
  for (const f of e.target.files) { const k = hkey(f.name.replace(/\.[^.]+$/, '')), c = k && S.cards.find((x) => hkey(x.h) === k); if (!c) { miss.push(f.name); continue; } if (await putAudio(c, f)) n++; }
  e.target.value = ''; renderPhrases(); toast(`Прикреплено записей: ${n}` + (miss.length ? `. Без пары: ${miss.slice(0, 3).join(', ')}${miss.length > 3 ? '…' : ''}` : ''));
};
$('#a-h').oninput = () => { $('#a-py').textContent = pyLine($('#a-h').value) || ' '; };
$('#addf').onsubmit = (e) => {
  e.preventDefault(); const h = $('#a-h').value.trim(), ru = $('#a-ru').value.trim();
  if (![...h].some(isHan)) { toast('В поле иероглифов нет иероглифов.'); return; }
  S.cards.unshift(mk(h, ru, $('#a-t').value.trim() || 'Мои')); save(); e.target.reset(); $('#a-py').textContent = ' '; renderPhrases(); toast('Фраза добавлена');
};
$('#impf').onsubmit = (e) => {
  e.preventDefault(); let n = 0;
  for (const line of $('#imp').value.split(/\r?\n/)) {
    const p = line.split(/\t| [-—–] |;|\|/).map((s) => s.trim()).filter(Boolean); if (p.length < 2) continue;
    let [a, b] = p; if (![...a].some(isHan)) [a, b] = [b, a];
    if (![...a].some(isHan) || S.cards.some((c) => c.h === a)) continue; S.cards.push(mk(a, b, 'Импорт')); n++;
  }
  save(); $('#imp').value = ''; renderPhrases(); toast(n ? `Импортировано фраз: ${n}` : 'Не нашёл строк вида «иероглифы — перевод»');
};

/* ---------- резервная копия ---------- */
const b2d = (b) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => ok(null); r.readAsDataURL(b); });
$('#exp').onclick = async () => {
  const blobs = await allBlobs(), audio = {};
  for (const [k, b] of Object.entries(blobs)) if (b && S.cards.some((c) => c.id === k)) audio[k] = await b2d(b);
  const data = JSON.stringify({ app: 'shen', v: 1, saved: new Date().toISOString(), state: S, audio });
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
  a.download = 'shen-backup-' + today() + '.json'; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('Файл резервной копии сохранён в «Загрузки».');
};
$('#impjson').onchange = async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  let d; try { d = JSON.parse(await f.text()); } catch { toast('Это не файл резервной копии Шэн.'); return; }
  if (!d || d.app !== 'shen' || !d.state || !Array.isArray(d.state.cards)) { toast('Это не файл резервной копии Шэн.'); return; }
  toast(`В файле ${d.state.cards.length} фраз. Текущие данные в этом браузере будут заменены.`, 'Заменить', async () => {
    S = d.state; norm();
    for (const [k, url] of Object.entries(d.audio || {})) { if (typeof url !== 'string' || !url.startsWith('data:audio/')) continue; try { await putBlob(k, await (await fetch(url)).blob()); } catch {} }
    userAudio.clear(); save(); renderVoices(); next(); route(); toast('Данные загружены.');
  });
};

/* ---------- прогресс ---------- */
function renderProgress() {
  const learned = S.cards.filter((c) => c.int >= 7).length, tot = Object.values(S.days).reduce((a, b) => a + b, 0);
  let st = 0; const d = new Date(); if (!S.days[ymd(d)]) d.setDate(d.getDate() - 1); while (S.days[ymd(d)]) { st++; d.setDate(d.getDate() - 1); }
  const ra = avg(S.recent);
  $('#pr-title').textContent = st ? `Серия: ${st} ${plural(st, 'день', 'дня', 'дней')} подряд` : 'Прогресс';
  $('#kpis').innerHTML = [[dueList().length, 'к повторению сейчас'], [S.cards.length, 'фраз в колоде'], [learned, 'выучено (интервал ≥ 7 дней)'], [ra == null ? '—' : ra + '%', 'средняя точность, 50 попыток'], [tot, 'попыток произношения']].map(([v, l]) => `<div class="kpi"><b>${v}</b><span class="mute small">${l}</span></div>`).join('');
  const days = []; for (let i = 13; i >= 0; i--) { const x = new Date(); x.setDate(x.getDate() - i); days.push(x); }
  const vals = days.map((x) => S.days[ymd(x)] || 0), mx = Math.max(1, ...vals);
  $('#bars').innerHTML = vals.map((v) => `<div style="height:${(v / mx) * 100}%">${v ? `<span>${v}</span>` : ''}</div>`).join('');
  $('#blab').innerHTML = days.map((x) => `<span>${x.getDate()}</span>`).join('');
  const hard = S.cards.filter((c) => c.sc && c.sc.length).sort((a, b) => avg(a.sc) - avg(b.sc)).slice(0, 8);
  $('#hard').innerHTML = hard.length ? hard.map((c) => { const a = avg(c.sc); return `<div class="it"><div><div class="hz">${esc(c.h)}</div><div class="py">${esc(pyLine(c.h))}</div><div>${esc(c.ru)}</div></div><div><div class="meter"><i style="width:${a}%;background:${a < 60 ? 'var(--red)' : a < 90 ? 'var(--tone)' : 'var(--ok)'}"></i></div><div class="mute small">${a}% · ${c.sc.length} поп.</div></div><div class="act"><button data-tr="${c.id}">Тренировать</button></div></div>`; }).join('') : '<p class="mute">Пока нет попыток — начните тренировку.</p>';
  $('#usage').textContent = 'Все данные хранятся только в этом браузере. Раз в неделю сохраняйте резервную копию во вкладке «Мои фразы».';
}
$('#hard').onclick = (e) => { const b = e.target.closest('[data-tr]'); if (!b) return; location.hash = 'train'; pick(S.cards.find((x) => x.id === b.dataset.tr)); };

/* ---------- навигация и запуск ---------- */
const VIEWS = ['train', 'phrases', 'progress'];
function route() {
  const v = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'train';
  document.querySelectorAll('.view').forEach((x) => x.classList.toggle('on', x.id === 'v-' + v));
  document.querySelectorAll('.tabs a').forEach((a) => a.toggleAttribute('aria-current', a.dataset.v === v));
  if (v === 'train') renderTrain(); if (v === 'phrases') renderPhrases(); if (v === 'progress') renderProgress();
}
addEventListener('hashchange', route);
document.addEventListener('pointerdown', () => { interacted = true; }, { once: true });
renderVoices(); next(); route();
setTimeout(() => { let seen = '1'; try { seen = localStorage.getItem('shen-voice-hint'); } catch {} if (!seen && voiceTip()) { $('#vbox').open = true; try { localStorage.setItem('shen-voice-hint', '1'); } catch {} } }, 1800);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
