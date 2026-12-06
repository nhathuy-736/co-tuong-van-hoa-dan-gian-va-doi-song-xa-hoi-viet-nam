(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const NS = 'http://www.w3.org/2000/svg';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ================= board drawing ================= */
const G = { r: {tuong:'帥', si:'仕', tuongvoi:'相', xe:'俥', phao:'炮', ma:'傌', tot:'兵'},
            b: {tuong:'將', si:'士', tuongvoi:'象', xe:'車', phao:'砲', ma:'馬', tot:'卒'} };
const C = 60, M = 40, W = M * 2 + C * 8, H = M * 2 + C * 9;
const px = c => M + c * C, py = r => M + r * C;
function el(tag, attrs = {}, parent) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }

function drawLines(svg, color, width, riverText) {
  const g = el('g', {stroke: color, 'stroke-width': width, fill: 'none', 'stroke-linecap': 'square'}, svg);
  el('rect', {x: px(0) - 7, y: py(0) - 7, width: C * 8 + 14, height: C * 9 + 14, 'stroke-width': width * 2.2}, g);
  for (let r = 0; r < 10; r++) el('line', {x1: px(0), y1: py(r), x2: px(8), y2: py(r)}, g);
  for (let c = 0; c < 9; c++) {
    if (c === 0 || c === 8) el('line', {x1: px(c), y1: py(0), x2: px(c), y2: py(9)}, g);
    else { el('line', {x1: px(c), y1: py(0), x2: px(c), y2: py(4)}, g); el('line', {x1: px(c), y1: py(5), x2: px(c), y2: py(9)}, g); }
  }
  [[0, 2], [7, 9]].forEach(([a, b]) => { el('line', {x1: px(3), y1: py(a), x2: px(5), y2: py(b)}, g); el('line', {x1: px(5), y1: py(a), x2: px(3), y2: py(b)}, g); });
  // position marks for Pháo and Tốt
  const marks = [[1,2],[7,2],[1,7],[7,7],[0,3],[2,3],[4,3],[6,3],[8,3],[0,6],[2,6],[4,6],[6,6],[8,6]];
  marks.forEach(([c, r]) => { const x = px(c), y = py(r), d = 5, l = 11;
    [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([sx, sy]) => { if ((c === 0 && sx < 0) || (c === 8 && sx > 0)) return;
      el('polyline', {points: (x + sx*(d+l)) + ',' + (y + sy*d) + ' ' + (x + sx*d) + ',' + (y + sy*d) + ' ' + (x + sx*d) + ',' + (y + sy*(d+l)), 'stroke-width': width * .8}, g); }); });
  if (riverText) {
    const t = el('g', {fill: color, 'font-family': "HanPiece, KaiTi, serif", 'font-size': 34, 'font-weight': 700, 'text-anchor': 'middle', 'dominant-baseline': 'central'}, svg);
    el('text', {x: px(2), y: (py(4) + py(5)) / 2}, t).textContent = '楚 河';
    el('text', {x: px(6), y: (py(4) + py(5)) / 2}, t).textContent = '漢 界';
  }
  return g;
}
let UID = 0;
function defs(svg) {
  const u = svg.dataset.uid = String(++UID);
  const d = el('defs', {}, svg);
  const rg = el('radialGradient', {id: 'face' + u, cx: '38%', cy: '32%', r: '75%'}, d);
  el('stop', {offset: '0', 'stop-color': '#fff8e2'}, rg); el('stop', {offset: '.45', 'stop-color': '#f2dfb3'}, rg); el('stop', {offset: '1', 'stop-color': '#cfa96d'}, rg);
  const f = el('filter', {id: 'shadow' + u, x: '-30%', y: '-30%', width: '160%', height: '160%'}, d);
  el('feDropShadow', {dx: 0, dy: 3, stdDeviation: 2.5, 'flood-color': '#2a1406', 'flood-opacity': .55}, f);
}
function makeSvg(host, opts = {}) {
  const svg = el('svg', {viewBox: '0 0 ' + W + ' ' + H, role: 'presentation'});
  if (opts.bg) el('rect', {x: 0, y: 0, width: W, height: H, fill: 'transparent'}, svg);
  defs(svg);
  drawLines(svg, opts.color || '#5a2e12', opts.width || 2, opts.river !== false);
  host.appendChild(svg);
  return svg;
}
function piece(svg, p, layer) {
  const g = el('g', {class: 'pc', 'data-type': p.t, 'data-side': p.s}, layer || svg);
  const col = p.s === 'r' ? '#b3201e' : '#1d1715';
  el('circle', {r: 26.5, fill: 'url(#face' + svg.dataset.uid + ')', stroke: '#f4e5c0', 'stroke-width': 2, filter: 'url(#shadow' + svg.dataset.uid + ')'}, g);
  el('circle', {r: 22, fill: 'none', stroke: col, 'stroke-width': 2.2}, g);
  const t = el('text', {'text-anchor': 'middle', 'dominant-baseline': 'central', y: 1, fill: col, 'font-size': 27, 'font-weight': 900, 'font-family': "HanPiece, KaiTi, serif"}, g);
  t.textContent = G[p.s][p.t];
  place(g, p.c, p.r);
  return g;
}
function place(g, c, r) { g.style.transform = 'translate(' + px(c) + 'px,' + py(r) + 'px)'; }

/* ghost boards (hero, end) */
$$('.board-ghost').forEach(h => makeSvg(h, {color: 'rgba(240,207,134,.9)', width: 1.6, river: false}));

/* ================= interactive board (chapter 3) ================= */
const START = [];
(function () {
  const back = ['xe','ma','tuongvoi','si','tuong','si','tuongvoi','ma','xe'];
  back.forEach((t, c) => { START.push({t, s: 'b', c, r: 0}); START.push({t, s: 'r', c, r: 9}); });
  [1, 7].forEach(c => { START.push({t: 'phao', s: 'b', c, r: 2}); START.push({t: 'phao', s: 'r', c, r: 7}); });
  [0, 2, 4, 6, 8].forEach(c => { START.push({t: 'tot', s: 'b', c, r: 3}); START.push({t: 'tot', s: 'r', c, r: 6}); });
})();
const lab = $('#labBoard');
if (lab) {
  const svg = makeSvg(lab);
  const zones = el('g', {}, svg);
  const Z = {};
  Z.cung = el('g', {class: 'zone'}, zones);
  [[0, 2], [7, 9]].forEach(([a, b]) => el('rect', {x: px(3), y: py(a), width: C * 2, height: C * 2, fill: 'rgba(179,32,30,.28)', stroke: '#b3201e', 'stroke-width': 3}, Z.cung));
  Z.song = el('g', {class: 'zone'}, zones);
  el('rect', {x: px(0), y: py(4), width: C * 8, height: C, fill: 'rgba(40,110,150,.35)', stroke: '#1f5f86', 'stroke-width': 3}, Z.song);
  Z.bien = el('g', {class: 'zone'}, zones);
  [0, 2, 4, 6, 8].forEach(c => [3, 6].forEach(r => el('circle', {cx: px(c), cy: py(r), r: 31, fill: 'none', stroke: '#dcaa4a', 'stroke-width': 4}, Z.bien)));
  const dots = el('g', {}, svg);
  const layer = el('g', {}, svg);
  const nodes = START.map(p => ({p, g: piece(svg, p, layer)}));
  const DOTS = { tuong: [[4,8]], si: [[4,8]], tuongvoi: [[0,7],[4,7]], xe: [[0,8],[0,7]], phao: [[7,8],[7,6],[7,5],[7,4],[7,3],[6,7],[5,7],[4,7],[3,7],[2,7],[7,0,'x']], ma: [[0,7],[2,7]], tot: [[4,5]] };
  const REP = { tuong: [4,9], si: [3,9], tuongvoi: [2,9], xe: [0,9], phao: [7,7], ma: [1,9], tot: [4,6] };
  const INFO = {
    cung: ['Cửu cung', '9 điểm có hai đường chéo: cung điện của Tướng. Tướng và Sĩ không được ra ngoài.'],
    song: ['Sông 楚河漢界', 'Ranh giới Sở – Hán. Tượng không được qua sông; Tốt qua sông mới được đi ngang.'],
    bien: ['Tốt trấn biên', 'Năm quân Tốt đứng hàng đầu, như lính canh giữ biên ải.'],
    tuong: ['Tướng 帥 · 將', 'Vua ở trong cung. Đi 1 bước ngang hoặc dọc; hai Tướng không được đối mặt.'],
    si: ['Sĩ 仕 · 士', 'Cận vệ của vua. Đi chéo 1 bước, chỉ trong cung.'],
    tuongvoi: ['Tượng 相 · 象', 'Quan giữ nhà. Đi chéo 2 bước, không được qua sông.'],
    xe: ['Xe 俥 · 車', 'Quân mạnh nhất. Đi thẳng, ngang dọc không giới hạn.'],
    phao: ['Pháo 炮 · 砲', 'Đi như Xe; muốn ăn quân phải nhảy qua đúng một quân làm “ngòi”.'],
    ma: ['Mã 傌 · 馬', 'Đi chữ nhật; bị “cản chân” nếu có quân đứng sát bên.'],
    tot: ['Tốt 兵 · 卒', 'Chỉ tiến, không lùi; qua sông mới được đi ngang.'],
  };
  const info = $('#labInfo');
  const btns = $$('[data-zone], [data-piece]');
  function reset() {
    btns.forEach(b => b.setAttribute('aria-pressed', 'false'));
    Object.values(Z).forEach(z => z.classList.remove('on'));
    nodes.forEach(n => n.g.classList.remove('dim'));
    dots.innerHTML = '';
  }
  function show(k) { info.innerHTML = '<b>' + INFO[k][0] + '</b><span>' + INFO[k][1] + '</span>'; }
  btns.forEach(b => b.addEventListener('click', () => {
    const on = b.getAttribute('aria-pressed') === 'true';
    reset(); if (on) return;
    b.setAttribute('aria-pressed', 'true');
    if (b.dataset.zone) { Z[b.dataset.zone].classList.add('on'); show(b.dataset.zone); return; }
    const t = b.dataset.piece; show(t);
    const [rc, rr] = REP[t];
    nodes.forEach(n => { if (!(n.p.c === rc && n.p.r === rr)) n.g.classList.add('dim'); });
    DOTS[t].forEach(([c, r, x]) => {
      if (x) el('circle', {cx: px(c), cy: py(r), r: 30, fill: 'none', stroke: '#d23a2c', 'stroke-width': 4, class: 'dot'}, dots);
      else el('circle', {cx: px(c), cy: py(r), r: 9, fill: '#2f7a5f', class: 'dot'}, dots);
    });
  }));
  // clicking a piece on the board selects its type
  nodes.forEach(n => { n.g.style.cursor = 'pointer'; n.g.addEventListener('click', () => { const b = $('[data-piece="' + n.p.t + '"]'); if (b) b.click(); }); });
}

/* ================= replay Hình 164 ================= */
const rb = $('#replayBoard');
if (rb) {
  const svg = makeSvg(rb);
  const marks = el('g', {}, svg);
  const layer = el('g', {}, svg);
  const P0 = [
    {id: 'bs1', t: 'si', s: 'b', c: 3, r: 0}, {id: 'bs2', t: 'si', s: 'b', c: 4, r: 1}, {id: 'bk', t: 'tuong', s: 'b', c: 5, r: 1},
    {id: 'bx1', t: 'xe', s: 'b', c: 1, r: 5}, {id: 'bx2', t: 'xe', s: 'b', c: 0, r: 8}, {id: 'bt', t: 'tot', s: 'b', c: 3, r: 8},
    {id: 'rx', t: 'xe', s: 'r', c: 2, r: 3}, {id: 'rb', t: 'tot', s: 'r', c: 5, r: 4}, {id: 'rp', t: 'phao', s: 'r', c: 7, r: 7}, {id: 'rk', t: 'tuong', s: 'r', c: 4, r: 9},
  ];
  const MV = [
    ['X7-4', 'r', [2,3], [5,3], 'Xe đỏ sang cột giữa, nhắm thẳng vào cung Tướng đen.'],
    ['S5.6', 'b', [4,1], [5,2], 'Sĩ đen lên chặn đường Xe.'],
    ['X4.1', 'r', [5,3], [5,2], '<b>Thí Xe!</b> Xe ăn Sĩ, chiếu Tướng.'],
    ['Tg6.1', 'b', [5,1], [5,2], 'Tướng đen buộc phải ăn Xe.'],
    ['P2-4', 'r', [7,7], [5,7], 'Pháo vào giữa, lấy Chốt làm ngòi: <b>chiếu</b>.'],
    ['X2-6', 'b', [1,5], [5,5], 'Xe đen về chặn, giữa Pháo và Tướng giờ có hai quân.'],
    ['B4.1', 'r', [5,4], [5,3], 'Chốt tiến: <b>chiếu</b>.'],
    ['Tg6/1', 'b', [5,2], [5,1], 'Tướng lùi.'],
    ['B4.1', 'r', [5,3], [5,2], 'Chốt tiến tiếp: <b>chiếu</b>.'],
    ['Tg6/1', 'b', [5,1], [5,0], 'Tướng lùi về sát đáy.'],
    ['B4.1', 'r', [5,2], [5,1], '<b>Chiếu bí!</b> Ăn Chốt thì bị Pháo chiếu; sang trái thì lộ mặt Tướng. Một Chốt gặp thời đã thắng.'],
  ];
  const nodes = {}; P0.forEach(p => nodes[p.id] = piece(svg, p, layer));
  const list = $('#moveList'), note = $('#moveNote');
  MV.forEach((m, i) => { const li = document.createElement('li'); li.className = m[1];
    li.innerHTML = '<i></i>' + (i % 2 === 0 ? (i / 2 + 1) + '. ' : '') + m[0]; li.addEventListener('click', () => go(i + 1)); list.appendChild(li); });
  let k = 0, timer = null;
  function state(n) {
    const s = P0.map(p => ({...p, dead: false}));
    for (let i = 0; i < n; i++) { const [, , f, t] = MV[i];
      const cap = s.find(p => !p.dead && p.c === t[0] && p.r === t[1]); if (cap) cap.dead = true;
      const mv = s.find(p => !p.dead && p.c === f[0] && p.r === f[1]); mv.c = t[0]; mv.r = t[1]; }
    return s;
  }
  function go(n) {
    k = Math.max(0, Math.min(MV.length, n));
    state(k).forEach(p => { const g = nodes[p.id]; place(g, p.c, p.r); g.style.opacity = p.dead ? 0 : 1; });
    marks.innerHTML = '';
    if (k > 0) { const [, side, f, t] = MV[k - 1];
      el('rect', {x: px(f[0]) - 27, y: py(f[1]) - 27, width: 54, height: 54, fill: 'none', stroke: side === 'r' ? '#b3201e' : '#1d1715', 'stroke-width': 2.5, 'stroke-dasharray': '6 5', rx: 6}, marks);
      el('rect', {x: px(t[0]) - 31, y: py(t[1]) - 31, width: 62, height: 62, fill: 'none', stroke: '#dcaa4a', 'stroke-width': 3.5, rx: 8}, marks); }
    $$('li', list).forEach((li, i) => { li.classList.toggle('done', i < k); li.classList.toggle('cur', i === k - 1); });
    note.innerHTML = k === 0 ? '<b>Đỏ đi trước.</b> Mục tiêu: chiếu bí Tướng đen. Đỏ chỉ còn Xe, Pháo, một Chốt; đen có hai Xe.' : MV[k - 1][4];
    $('#rpNext').textContent = k === MV.length ? 'Xem lại ↺' : 'Nước tiếp →';
  }
  $('#rpNext').addEventListener('click', () => go(k === MV.length ? 0 : k + 1));
  $('#rpPrev').addEventListener('click', () => go(k - 1));
  $('#rpStart').addEventListener('click', () => go(0));
  $('#rpPlay').addEventListener('click', e => {
    if (timer) { clearInterval(timer); timer = null; e.target.textContent = '▶ Tự chạy'; return; }
    if (k === MV.length) go(0);
    e.target.textContent = '❚❚ Dừng';
    timer = setInterval(() => { if (k >= MV.length) { clearInterval(timer); timer = null; e.target.textContent = '▶ Tự chạy'; return; } go(k + 1); }, 1500);
  });
  go(0);
}

/* ================= navigation ================= */
const scenes = $$('.scene');
const railLinks = $$('.rail-link');
const bar = $('#progressBar');
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  const ch = +e.target.dataset.ch;
  railLinks.forEach(a => a.classList.toggle('active', +a.dataset.ch === ch));
}), {rootMargin: '-45% 0px -50% 0px'});
scenes.forEach(s => io.observe(s));
addEventListener('scroll', () => { const h = document.documentElement; bar.style.width = (h.scrollTop / (h.scrollHeight - h.clientHeight) * 100) + '%'; }, {passive: true});

const menu = $('#menu'), menuBtn = $('#menuBtn');
function setMenu(open) { menu.classList.toggle('open', open); menu.setAttribute('aria-hidden', String(!open)); menuBtn.setAttribute('aria-expanded', String(open)); if (open) $('.menu-card', menu).focus(); }
menuBtn.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
$('#menuClose').addEventListener('click', () => setMenu(false));
$$('a', menu).forEach(a => a.addEventListener('click', () => setMenu(false)));

function currentIndex() { let best = 0, bd = Infinity; scenes.forEach((s, i) => { const d = Math.abs(s.getBoundingClientRect().top); if (d < bd) { bd = d; best = i; } }); return best; }
function goScene(d) {
  const i = currentIndex(); const s = scenes[i]; const r = s.getBoundingClientRect();
  // inside a tall scene: page through it first
  if (d > 0 && r.bottom > innerHeight + 40) { scrollBy({top: innerHeight * .85, behavior: reduce ? 'auto' : 'smooth'}); return wait(520); }
  if (d < 0 && r.top < -40) { scrollBy({top: Math.max(r.top, -innerHeight * .85), behavior: reduce ? 'auto' : 'smooth'}); return wait(520); }
  const j = Math.max(0, Math.min(scenes.length - 1, i + d));
  if (j === i) return wait(200);
  return morphTo(scenes[j], d);
}

/* ================= small interactions ================= */
const vb = $('#verseBtn');
if (vb) vb.addEventListener('click', () => { const a = $('#verseAnswer'); a.hidden = !a.hidden; vb.setAttribute('aria-expanded', String(!a.hidden)); vb.textContent = a.hidden ? 'Ai viết hai câu này?' : 'Ẩn đáp án'; });

$$('.strip').forEach(st => {
  $$('.strip-btn[data-strip="' + st.id + '"]').forEach(b => b.addEventListener('click', () => {
    const w = st.querySelector('li').getBoundingClientRect().width + 18;
    st.scrollBy({left: (b.classList.contains('next') ? 1 : -1) * w * 2, behavior: 'smooth'});
  }));
  let down = false, sx = 0, sl = 0, moved = false;
  st.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl = st.scrollLeft; });
  addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 4) { moved = true; st.classList.add('drag'); } st.scrollLeft = sl - dx; });
  addEventListener('pointerup', () => { if (!down) return; down = false; st.classList.remove('drag'); });
  st.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  st.addEventListener('dragstart', e => e.preventDefault());
});

const cr = $('#cmpRange');
if (cr) { const upd = () => { $('#cmpBefore').style.clipPath = 'inset(0 ' + (100 - cr.value) + '% 0 0)'; $('#cmpHandle').style.left = cr.value + '%'; }; cr.addEventListener('input', upd); upd(); }

$$('.video').forEach(v => $('.play', v).addEventListener('click', () => {
  const f = document.createElement('iframe');
  f.src = 'https://www.youtube-nocookie.com/embed/' + v.dataset.id + '?autoplay=1&rel=0&start=' + (v.dataset.start || 0);
  f.title = v.dataset.title; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true;
  v.innerHTML = ''; v.appendChild(f);
}));

$$('.flip').forEach(b => b.addEventListener('click', () => b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'))));
$$('.legend').forEach(b => b.addEventListener('click', () => b.setAttribute('aria-expanded', String(b.getAttribute('aria-expanded') !== 'true'))));

let score = 0, answered = 0; const total = $$('.qcard').length;
$$('.qcard').forEach(q => $$('.opts button', q).forEach(b => b.addEventListener('click', () => {
  if (q.dataset.done) return; q.dataset.done = 1; answered++;
  const ans = +q.dataset.ans, btns = $$('.opts button', q);
  btns[ans].classList.add('right');
  if (+b.dataset.i === ans) { score++; $('.fb', q).textContent = 'Chính xác!'; } else { b.classList.add('wrong'); $('.fb', q).textContent = 'Đáp án: ' + btns[ans].textContent; }
  $('#score').textContent = 'Điểm: ' + score + ' / ' + total + (answered === total ? (score === total ? ' · Kiện tướng!' : ' · Hết ván!') : '');
})));

/* lightbox */
const lb = $('#lightbox'), lbImg = $('#lbImg');
const pics = $$('.ph img');
let li = 0;
function lbShow(i) { li = (i + pics.length) % pics.length; const im = pics[li]; lbImg.src = im.currentSrc || im.src; lbImg.alt = im.alt; $('#lbCap').textContent = im.dataset.cap || im.alt; $('#lbCredit').textContent = im.dataset.credit || ''; }
function lbOpen(i) { lbShow(i); lb.classList.add('open'); lb.setAttribute('aria-hidden', 'false'); $('#lbClose').focus(); }
function lbClose() { lb.classList.remove('open'); lb.setAttribute('aria-hidden', 'true'); }
pics.forEach((im, i) => im.closest('.ph').addEventListener('click', () => lbOpen(i)));
$('#lbClose').addEventListener('click', lbClose);
$('#lbPrev').addEventListener('click', () => lbShow(li - 1));
$('#lbNext').addEventListener('click', () => lbShow(li + 1));
lb.addEventListener('click', e => { if (e.target === lb) lbClose(); });

/* credits list (auto from every captioned image) */
const cl = $('#creditList');
if (cl) { const seen = new Set();
  $$('img[data-credit]').forEach(im => { const k = im.dataset.cap + '|' + im.dataset.credit; if (seen.has(im.getAttribute('src'))) return; seen.add(im.getAttribute('src'));
    const l = document.createElement('li'); l.innerHTML = '<b></b> · <span></span>'; l.querySelector('b').textContent = im.dataset.cap || im.alt; l.querySelector('span').textContent = im.dataset.credit; cl.appendChild(l); });
}

/* reveal on scroll */
const rv = ['.tl-card', '.masonry .ph', '.gallery > *', '.legend', '.flip', '.qcard', '.prop', '.medal', '.file-line li', '.lab-photos .ph', '.stat-discs li'];
$$(rv.join(',')).forEach(e => { e.classList.add('reveal'); const sib = Array.from(e.parentElement.children).indexOf(e); e.style.setProperty('--d', (sib % 6) * 90 + 'ms'); });
const rio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rio.unobserve(e.target); } }), {threshold: .15});
$$('.reveal').forEach(e => rio.observe(e));

/* keyboard (presenter) */
/* ================= morph transitions (View Transitions API) ================= */
function wait(ms) { return new Promise(r => setTimeout(r, ms)); }
const canMorph = !reduce && typeof document.startViewTransition === 'function';
let morphing = null;
function tagDisc(s, on) { const e = s && s.querySelector('.ch-head .disc'); if (e) e.style.viewTransitionName = on ? 'm-disc' : ''; }
function morphTo(t, d) {
  if (!canMorph) { t.scrollIntoView({behavior: reduce ? 'auto' : 'smooth'}); return wait(600); }
  if (morphing) return morphing;
  const cur = scenes[currentIndex()];
  if (t === cur && Math.abs(t.getBoundingClientRect().top) < 2) return wait(0);
  const root = document.documentElement;
  root.dataset.dir = (d != null ? d : scenes.indexOf(t) - scenes.indexOf(cur)) >= 0 ? 'down' : 'up';
  tagDisc(cur, true);
  const vt = document.startViewTransition(() => {
    tagDisc(cur, false);
    root.style.scrollSnapType = 'none';
    window.scrollTo({top: t.getBoundingClientRect().top + scrollY, behavior: 'instant'});
    $$('.reveal', t).forEach(e => e.classList.add('in'));
    tagDisc(t, true);
  });
  morphing = vt.finished.catch(() => {}).then(() => { tagDisc(t, false); root.style.scrollSnapType = ''; morphing = null; });
  return morphing;
}
/* one wheel gesture = one scene (desktop); touch screens keep native scrolling */
const wheelNav = () => canMorph && matchMedia('(pointer: fine)').matches && innerWidth > 900 && innerHeight > 560;
let wLock = false, wLast = 0;
addEventListener('wheel', e => {
  if (!wheelNav() || e.ctrlKey || menu.classList.contains('open') || (lb && lb.classList.contains('open'))) return;
  if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  e.preventDefault();
  wLast = performance.now();
  if (wLock || Math.abs(e.deltaY) < 4) return;
  wLock = true;
  goScene(e.deltaY > 0 ? 1 : -1).then(() => { const rel = () => { if (performance.now() - wLast > 160) wLock = false; else setTimeout(rel, 50); }; rel(); });
}, {passive: false});
/* in-page links (rail, menu, cover) also morph */
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a || !canMorph || e.defaultPrevented) return;
  const id = a.getAttribute('href').slice(1); const t = id === 'top' ? scenes[0] : document.getElementById(id);
  if (!t || !t.classList.contains('scene')) return;
  e.preventDefault();
  const go = () => { morphTo(t); history.replaceState(null, '', '#' + id); };
  if (a.closest('#menu')) setTimeout(go, 260); else go();
});

addEventListener('keydown', e => {
  if (e.target.matches('input, textarea')) return;
  if (lb.classList.contains('open')) { if (e.key === 'Escape') lbClose(); if (e.key === 'ArrowRight') lbShow(li + 1); if (e.key === 'ArrowLeft') lbShow(li - 1); return; }
  if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); return; }
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  const k = e.key.toLowerCase();
  if (k === 'm') { setMenu(!menu.classList.contains('open')); return; }
  if (k === 'f') { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); return; }
  if (menu.classList.contains('open')) return;
  if (['arrowdown', 'pagedown', ' '].includes(k)) { e.preventDefault(); goScene(1); }
  else if (['arrowup', 'pageup'].includes(k)) { e.preventDefault(); goScene(-1); }
  else if (k === 'home') { e.preventDefault(); morphTo(scenes[0], -1); }
  else if (k === 'end') { e.preventDefault(); morphTo(scenes[scenes.length - 1], 1); }
});
})();
