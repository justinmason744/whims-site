/* The Whims site: one screen you can draw on. Drawing code ported from the app's own character renderer. */
(() => {
/* "See how it works" waits, so the headline and the phone get the first look. Scrolling brings the arrow at once. */
function cueHint(wait = 5000) { setTimeout(() => document.body.classList.add('cued'), wait); }
/* daily totals of how far people get, once a visit each: nothing about who. The words match website_counts in the database. */
const count = (() => { const sent = new Set(), f = document.getElementById('join'), host = (() => { try { return new URL(document.referrer).hostname; } catch { return ''; } })();
  const came = /(^|\.)justinmasondesign\.com$/.test(host) || location.search.includes('from=portfolio') ? 'portfolio' : /(^|\.)(linkedin\.com|lnkd\.in)$|^com\.linkedin/.test(host) ? 'linkedin' : /(^|\.)(google|bing|duckduckgo|yahoo|ecosia)\./.test(host) ? 'search' : !host || host === location.hostname ? 'direct' : 'elsewhere';
  return step => { if (sent.has(step) || navigator.webdriver || location.hostname !== 'getwhims.app') return; sent.add(step);
    fetch(f.dataset.url.replace('join_website_list', 'count_website'), { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json', apikey: f.dataset.key }, body: JSON.stringify({ step, came }) }).catch(() => {}); }; })();
const TYPE = window.WHIMS_TYPE, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
/* words arrive as letters and positions, so each letter's shape is sent once */
const lettering = l => l.g.map(([k, x]) => `<path transform="translate(${x})" d="${TYPE.glyphs[k]}"/>`).join('');
const outline = l => { if (!l.p2) { l.p2 = new Path2D(); l.g.forEach(([k, x]) => l.p2.addPath(new Path2D(TYPE.glyphs[k]), new DOMMatrix([1, 0, 0, 1, x, 0]))); } return l.p2; };
function setType(root = document) { root.querySelectorAll('[data-type]').forEach(el => { const lines = TYPE[el.dataset.type], lead = +(el.dataset.lead || 1.14) * 1000, w = Math.max(...lines.map(l => l.w)), mid = el.dataset.align !== 'left'; el.innerHTML = `<svg viewBox="-20 -900 ${w + 40} ${lead * (lines.length - 1) + 1180}" style="width:${(w + 40) / 1000}em" aria-hidden="true">${lines.map((l, i) => `<g transform="translate(${mid ? (w - l.w) / 2 : 0} ${i * lead})">${lettering(l)}</g>`).join('')}</svg>`; if (!mid) { const v = el.firstChild, x = Math.min(...[...v.children].map(g => g.getBBox().x)); v.style.setProperty('--bear', -(20 + x) / 1000 + 'em'); } }); }
/* true once Whims is on the App Store: see LAUNCHED in site.py */
const OUT = document.body.classList.contains('out');
const INK = '#15161a', TAU = Math.PI * 2;
/* the line's wobble, the same as the app's: redraws a second, and how far a point wanders as a share of the line's width */
const BOIL = 3, WANDER = .3, STIR = .6;
/* light or dark: whatever the device says, until someone taps the box */
const root = document.documentElement; let dark = root.dataset.theme === 'dark', plain = INK, wide = 0;
const chalk = () => dark ? '#eceef2' : INK;
/* everything inside is drawn in this color, and this much thicker */
function inColor(col, more, f) { const a = plain, b = wide; plain = col; wide = more; f(); plain = a; wide = b; }
const PAL = {
  faded: ['#7FA88A', '#A9CDB1', '#CFE6D3', '#EEF6EF'], grey: ['#9AA0A8', '#BEC3CA', '#DADDE2', '#F0F1F4'],
  bark: ['#7E5233', '#B98A60', '#D8AF86', '#EFD8BE'], moon: ['#D9A400', '#F3D34E', '#F9E88F', '#FFF8D2'], bubble: ['#1F4FE0', '#4F86FF', '#9DBBFF', '#D8E4FF'], heart: ['#D62E5C', '#FF5C7A', '#FF9EA6', '#FFD3CF'],
  star: ['#F0701E', '#FF9433', '#FFB84D', '#FFDF94'], gift: ['#7A3FD6', '#A574FF', '#D2B8FF', '#EDE3FF'],
  sun: ['#F08C00', '#FFB938', '#FFD978', '#FFF0C2'], mint: ['#0B7A6B', '#22B39C', '#7FDCC9', '#CFF3EA'],
  pink: ['#B5179E', '#E14FC4', '#F49BE0', '#FBD5F2'], leaf: ['#2B8A3E', '#51C06A', '#A3E2A8', '#DDF5DD'], sky: ['#1971C2', '#4DA3F0', '#A5D2FA', '#DCEEFE']
};
const rng = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
/* a line redrawn: every number stays near the first drawing's own, as in the app (InkRandom in Pen.swift), so it wobbles without leaping about */
const wobbly = (seed, b, far) => { const a = rng(seed), q = rng(seed + b * far), r = () => { const s = a(); return s + (q() - s) * STIR; }; r.steady = () => { q(); return a(); }; return r; };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, easeOut = v => 1 - Math.pow(1 - v, 3);
const can = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/* ---------- pen ---------- */
function smooth(c, p) { const n = p.length, P = i => p[(i + n) % n]; c.beginPath(); c.moveTo((P(0)[0] + P(1)[0]) / 2, (P(0)[1] + P(1)[1]) / 2);
  for (let i = 1; i <= n; i++) { const a = P(i), b = P(i + 1); c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } c.closePath(); }
function flat(p) { const n = p.length; if (n < 3) return p.slice(); const out = [p[0]]; let cur = p[0];
  for (let i = 1; i < n - 1; i++) { const q = p[i], e = [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2];
    for (let k = 1; k <= 6; k++) { const u = k / 6, a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, d = u * u; out.push([a * cur[0] + b * q[0] + d * e[0], a * cur[1] + b * q[1] + d * e[1]]); } cur = e; }
  out.push(p[n - 1]); return out; }
function pen(c, pts, r, w, closed, col = plain) {
  const J = w * WANDER, j = pts.map(p => [p[0] + (r() - .5) * J, p[1] + (r() - .5) * J]);
  if (closed) { const n = j.length; if ((r.steady || r)() < .6) { j.push([j[0][0] + (r() - .5) * w * .9, j[0][1] + (r() - .5) * w * .9]); const a = j[0], b = j[1]; j.push([a[0] + (b[0] - a[0]) * .5 + w * .5, a[1] + (b[1] - a[1]) * .5 + w * .5]); }
    else j.push([j[n - 1][0] * .4 + j[0][0] * .6, j[n - 1][1] * .4 + j[0][1] * .6]); }
  const P = flat(j), ph = r() * 6, ph2 = r() * 6; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = col;
  for (let i = 1; i < P.length; i++) { c.lineWidth = Math.max(.8, w * (.84 + .34 * Math.sin(i * .11 + ph) + .1 * Math.sin(i * .5 + ph2))) + wide; c.beginPath(); c.moveTo(...P[i - 1]); c.lineTo(...P[i]); c.stroke(); } }
const curve = (c, x1, y1, cx, cy, x2, y2, r, w, col) => pen(c, [[x1, y1], [(x1 + cx) / 2, (y1 + cy) / 2], [cx, cy], [(cx + x2) / 2, (cy + y2) / 2], [x2, y2]], r, w, false, col);
function dot(c, x, y, z, r) { c.beginPath(); c.ellipse(x + (r() - .5) * z * .2, y + (r() - .5) * z * .2, z * (.86 + r() * .18), z * (1.04 + r() * .22), (r() - .5) * .6, 0, 7); c.fillStyle = INK; c.fill(); }
function blush(c, x, y, z) { c.fillStyle = 'rgba(255,96,110,.26)'; c.beginPath(); c.ellipse(x, y, z, z * .56, 0, 0, 7); c.fill(); }

/* ---------- watercolor ---------- */
let GRAIN; function grain() { if (GRAIN) return GRAIN; const g = can(96, 96), x = g.getContext('2d'), R = rng(99); for (let i = 0; i < 1300; i++) { x.fillStyle = `rgba(0,0,0,${.15 + R() * .5})`; const z = .4 + R() * 1.1; x.fillRect(R() * 96, R() * 96, z, z); } return GRAIN = g; }
const BLUR = 'filter' in CanvasRenderingContext2D.prototype;
function rough(p, s, seed, amp) { const R = rng(seed), a1 = R() * 6, a2 = R() * 6, a3 = R() * 6; return p.map(q => { const a = Math.atan2(q[1], q[0]), k = 1 + amp * (.55 * Math.sin(a * 5 + a1) + .35 * Math.sin(a * 9 + a2) + .25 * Math.sin(a * 15 + a3)); return [q[0] * k, q[1] * k]; }); }
function paint(c, pts, pal, s, seed) {
  const P = PAL[pal], R = rng(seed * 7 + 3), a1 = R() * 6, a2 = R() * 6;
  const base = pts.map(q => { const a = Math.atan2(q[1], q[0]), k = 1 + .05 * Math.sin(a * 2 + a1) + .035 * Math.sin(a * 3 + a2); return [q[0] * k + s * .06, q[1] * k + s * .065]; });
  const g = c.createLinearGradient(-s * .5, -s * .4, s * .5, s * .5); [P[1], P[2], P[2], P[3]].forEach((h, i) => g.addColorStop(i / 3, h));
  c.save();
  [[.03, .55, 0, 0], [.045, .4, .018, -.012], [.022, .35, -.01, .016]].forEach(([amp, a, dx, dy], i) => { c.globalAlpha = a; c.save(); c.translate(dx * s, dy * s); smooth(c, rough(base, s, seed + i * 31, amp)); c.fillStyle = g; c.fill(); c.restore(); });
  const E = rough(base, s, seed, .026); smooth(c, E); c.clip();
  c.globalAlpha = BLUR ? .6 : .3; c.strokeStyle = P[1]; c.lineWidth = s * .04; if (BLUR) c.filter = `blur(${Math.max(1, s * .02)}px)`; smooth(c, E); c.stroke(); if (BLUR) c.filter = 'none';
  c.globalCompositeOperation = 'destination-out'; c.globalAlpha = 1;
  const an = R() * TAU, gx = Math.cos(an) * s * .5, gy = Math.sin(an) * s * .5, lg = c.createLinearGradient(-gx, -gy, gx, gy); lg.addColorStop(0, 'rgba(0,0,0,0)'); lg.addColorStop(.55, 'rgba(0,0,0,.05)'); lg.addColorStop(1, 'rgba(0,0,0,.42)'); c.fillStyle = lg; c.fillRect(-s, -s, s * 2, s * 2);
  for (let i = 0; i < 4; i++) { const bx = (R() - .5) * s * .6, by = (R() - .5) * s * .6, br = s * (.08 + R() * .12), q = c.createRadialGradient(bx, by, 0, bx, by, br); q.addColorStop(0, 'rgba(0,0,0,.3)'); q.addColorStop(.75, 'rgba(0,0,0,.12)'); q.addColorStop(.9, 'rgba(0,0,0,0)'); c.fillStyle = q; c.fillRect(bx - br, by - br, br * 2, br * 2); }
  c.globalAlpha = .22; c.fillStyle = c.createPattern(grain(), 'repeat'); c.fillRect(-s, -s, s * 2, s * 2); c.restore();
}

/* the white paper showing around a painted shape */
function cutout(c, P, s) { c.fillStyle = c.strokeStyle = '#f6f7f9'; c.lineWidth = Math.max(3, s * .045); c.lineJoin = 'round'; [0, .062].forEach(o => { smooth(c, P.map(p => [p[0] + o * s, p[1] + o * s])); c.fill(); c.stroke(); }); }

/* ---------- bodies, in a unit square ---------- */
const ring = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * TAU, i));
const polar = (n, f) => ring(n, a => { const r = f(a); return [Math.cos(a) * r, Math.sin(a) * r]; });
const BODY = {
  moon: () => { const p = [], R = .43, a = 1.12, x = .1; for (let i = 0; i <= 26; i++) { const q = -a - i / 26 * (TAU - 2 * a); p.push([x + Math.cos(q) * R, Math.sin(q) * R]); } const [ex, ey] = p[26]; for (let i = 1; i < 13; i++) { const u = i / 13; p.push([(1 - u) * (1 - u) * ex + 2 * u * (1 - u) * -.03 + u * u * ex, ey * (1 - 2 * u)]); } return p; },
  bubble: () => { const p = []; for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; if (a > 2 && a < 2.5) { if (i === 11) p.push([-.47, .47]); continue; } p.push([Math.cos(a) * .47, -.04 + Math.sin(a) * .36]); } return p; },
  heart: () => ring(36, a => { let x = 16 * Math.sin(a) ** 3, y = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)); if (x < 0) { x *= 1.15; if (y < 0) y *= 1.12; } else { x *= .9; if (y < 0) y *= .9; } if (y > 0) x += y * .2; return [x * .029, y * .029 + .03]; }),
  star: () => polar(40, a => .27 + .23 * Math.abs(Math.cos(2 * (a + .15))) ** 2.2),
  sun: () => polar(24, a => .35 * (1 + .04 * Math.sin(a * 3 + 1))),
  gift: () => { const v = [[-.42, -.3], [.42, -.29], [.42, -.13], [.35, -.13], [.36, .4], [-.35, .41], [-.35, -.13], [-.42, -.13]], o = []; v.forEach((a, i) => { const b = v[(i + 1) % 8]; for (let k = 0; k < 4; k++) o.push([mix(a[0], b[0], k / 4), mix(a[1], b[1], k / 4)]); }); return o; },
  cloud: () => ring(60, a => { const p = .3 + .15 * Math.abs(Math.sin(a * 2.5 + .35)) ** .7; return [Math.cos(a) * p * 1.1, Math.min(.27 + .02 * Math.cos(a * 4), Math.sin(a) * p * .95)]; }),
  flower: () => polar(60, a => .3 + .15 * Math.abs(Math.cos(a * 2.5 + .2)) ** .8),
  ghost: () => ring(60, a => { if (Math.sin(a) <= .5) return [Math.cos(a) * .38, Math.sin(a) * .42 - .02]; const x = Math.cos(a) / Math.cos(Math.PI / 6); return [x * .36, .35 + .055 * Math.cos(x * Math.PI * 3)]; }),
  drop: () => ring(48, a => { const t = a + Math.PI / 2, b = Math.abs(Math.sin(t / 2)) ** 1.25; return [.42 * Math.sin(t) * b, -.44 * Math.cos(t) + .02]; })
};
/* where the face sits and how wide the body is there */
function fit(pts, at) {
  let y = at, xs = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] - y) * (b[1] - y) < 0) xs.push(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])); }
  xs.sort((a, b) => a - b); let l = -.3, r = .3, best = 0; for (let i = 0; i + 1 < xs.length; i += 2) if (xs[i + 1] - xs[i] > best) { best = xs[i + 1] - xs[i]; l = xs[i]; r = xs[i + 1]; } return { l, r, x: (l + r) / 2, y, k: clamp((r - l) / .62, .5, 1.05) }; }

/* ---------- faces ---------- */
function mouth(c, p, r, w, tongue) { c.save(); smooth(c, p); c.fillStyle = INK; c.fill(); c.clip(); if (tongue) { c.fillStyle = '#FF7A8C'; c.beginPath(); c.ellipse(tongue[0], tongue[1], tongue[2], tongue[2] * .7, 0, 0, 7); c.fill(); } c.restore(); pen(c, p, r, w * .8, true); }
const FACE = {
  eager(c, s, r, w) { dot(c, -s * .12, 0, s * .044, r); dot(c, s * .1, -s * .015, s * .032, r); pen(c, [[-s * .18, -s * .1], [-s * .08, -s * .125]], r, w * .8); pen(c, [[s * .05, -s * .115], [s * .15, -s * .1]], r, w * .8); mouth(c, [[-s * .09, s * .08], [s * .08, s * .07], [s * .03, s * .18], [-s * .04, s * .18]], r, w, [0, s * .16, s * .035]); },
  shy(c, s, r, w) { dot(c, -s * .11, s * .02, s * .028, r); dot(c, s * .1, s * .025, s * .028, r); curve(c, -s * .045, s * .1, -s * .01, s * .125, s * .03, s * .095, r, w); blush(c, -s * .2, s * .08, s * .055); blush(c, s * .19, s * .08, s * .055); },
  wink(c, s, r, w) { dot(c, -s * .1, -s * .02, s * .036, r); curve(c, s * .055, -s * .02, s * .1, -s * .055, s * .145, -s * .02, r, w); mouth(c, [[-s * .12, s * .07], [s * .12, s * .04], [s * .04, s * .16], [-s * .05, s * .165]], r, w); },
  whistle(c, s, r, w) { dot(c, -s * .07, -s * .01, s * .032, r); dot(c, s * .12, -s * .02, s * .032, r); curve(c, s * .07, -s * .135, s * .12, -s * .14, s * .165, -s * .1, r, w * .8); pen(c, ring(10, a => [s * .05 + Math.cos(a) * s * .026, s * .11 + Math.sin(a) * s * .033]), r, w * .9, true); blush(c, -s * .15, s * .08, s * .045); curve(c, -s * .13, -s * .09, -s * .08, -s * .13, -s * .03, -s * .125, r, w * .8); },
  asleep(c, s, r, w) { curve(c, -s * .16, 0, -s * .105, s * .03, -s * .05, 0, r, w); curve(c, s * .05, 0, s * .105, s * .03, s * .16, 0, r, w); pen(c, [[-s * .04, s * .12], [0, s * .115], [s * .045, s * .122]], r, w); },
  calm(c, s, r, w) { curve(c, -s * .145, -s * .01, -s * .1, s * .02, -s * .055, -s * .01, r, w); curve(c, s * .055, -s * .01, s * .1, s * .02, s * .145, -s * .01, r, w); curve(c, -s * .06, s * .09, 0, s * .13, s * .06, s * .09, r, w); },
  brave(c, s, r, w) { pen(c, [[-s * .16, -s * .085], [-s * .06, -s * .05]], r, w); pen(c, [[s * .16, -s * .085], [s * .06, -s * .05]], r, w); dot(c, -s * .1, 0, s * .032, r); dot(c, s * .1, 0, s * .032, r); curve(c, -s * .08, s * .09, 0, s * .13, s * .09, s * .075, r, w); },
  glad(c, s, r, w) { dot(c, -s * .1, 0, s * .036, r); dot(c, s * .1, 0, s * .033, r); curve(c, -s * .08, s * .07, 0, s * .16, s * .08, s * .07, r, w); blush(c, -s * .19, s * .07, s * .045); blush(c, s * .19, s * .07, s * .045); },
  unsure(c, s, r, w) { dot(c, -s * .1, 0, s * .028, r); dot(c, s * .11, s * .005, s * .038, r); pen(c, [[-s * .08, s * .11], [-s * .03, s * .09], [s * .02, s * .115], [s * .07, s * .09]], r, w); },
  grin(c, s, r, w) { dot(c, -s * .1, -s * .02, s * .04, r); dot(c, s * .1, -s * .02, s * .034, r); mouth(c, [[-s * .13, s * .06], [0, s * .085], [s * .13, s * .055], [s * .07, s * .19], [-s * .06, s * .195]], r, w, [0, s * .165, s * .05]); },
  swoon(c, s, r, w) { curve(c, -s * .15, -s * .01, -s * .1, s * .035, -s * .055, -s * .01, r, w); curve(c, s * .055, -s * .01, s * .1, s * .035, s * .15, -s * .01, r, w); curve(c, -s * .07, s * .08, 0, s * .165, s * .07, s * .08, r, w); blush(c, -s * .2, s * .07, s * .06); blush(c, s * .2, s * .07, s * .06); },
  laugh(c, s, r, w) { pen(c, [[-s * .16, -s * .05], [-s * .07, -s * .01], [-s * .155, s * .03]], r, w); pen(c, [[s * .16, -s * .05], [s * .07, -s * .01], [s * .155, s * .03]], r, w); mouth(c, [[-s * .09, s * .07], [s * .1, s * .06], [s * .06, s * .185], [-s * .04, s * .18]], r, w, [s * .01, s * .155, s * .04]); },
  laughing(c, s, r, w) { [-1, 1].forEach(d => curve(c, d * s * .115 - s * .055, -s * .02, d * s * .115, -s * .1, d * s * .115 + s * .055, -s * .02, r, w)); mouth(c, [[-s * .12, s * .045], [0, s * .055], [s * .12, s * .045], [s * .075, s * .18], [0, s * .205], [-s * .075, s * .18]], r, w, [0, s * .18, s * .06]); },
  giddy(c, s, r, w) { [-1, 1].forEach(d => pen(c, [[d * s * .145, -s * .035], [d * s * .06, 0], [d * s * .145, s * .03]], r, w)); mouth(c, [[-s * .1, s * .065], [s * .1, s * .065], [s * .05, s * .19], [-s * .05, s * .19]], r, w, [0, s * .16, s * .042]); blush(c, -s * .2, s * .07, s * .05); blush(c, s * .2, s * .07, s * .05); },
  proud(c, s, r, w) { [-1, 1].forEach(d => { pen(c, [[d * s * .155, -s * .085], [d * s * .1, -s * .11], [d * s * .05, -s * .095]], r, w * .85); curve(c, d * s * .1 - s * .045, -s * .015, d * s * .1, s * .026, d * s * .1 + s * .045, -s * .015, r, w); }); curve(c, -s * .11, s * .065, 0, s * .218, s * .11, s * .065, r, w); },
  relieved(c, s, r, w) { [-1, 1].forEach(d => curve(c, d * s * .1 - s * .045, -s * .01, d * s * .1, s * .034, d * s * .1 + s * .045, -s * .01, r, w)); curve(c, -s * .06, s * .09, 0, s * .148, s * .06, s * .09, r, w); },
  joy(c, s, r, w) { curve(c, -s * .15, 0, -s * .105, -s * .05, -s * .06, 0, r, w); curve(c, s * .06, 0, s * .105, -s * .05, s * .15, 0, r, w); mouth(c, [[-s * .1, s * .06], [s * .1, s * .055], [s * .05, s * .18], [-s * .05, s * .18]], r, w, [0, s * .15, s * .04]); blush(c, -s * .21, s * .07, s * .045); blush(c, s * .21, s * .07, s * .045); }
};
const FACES = ['glad', 'eager', 'shy', 'wink', 'brave', 'calm', 'whistle', 'unsure'];
function arm(c, x, y, ang, len, bend, r, w, s, g) { len *= g; const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len; if (len < 2) return; curve(c, x, y, (x + ex) / 2 + Math.cos(ang + 1.57) * bend, (y + ey) / 2 + Math.sin(ang + 1.57) * bend, ex, ey, r, w); if (g < .8) return; const h = s * .044, hx = ex + Math.cos(ang) * h * .7, hy = ey + Math.sin(ang) * h * .7; c.beginPath(); c.ellipse(hx, hy, h, h * .9, 0, 0, 7); c.fillStyle = '#fff'; c.fill(); pen(c, ring(8, a => [hx + Math.cos(a) * h, hy + Math.sin(a) * h * .9]), r, w * .85, true); }

/* how each one stands, then how it celebrates: [side, angle, length, bend] per arm. 1 is the right side. */
const POSE = {
  moon: { rest: [[1, -.5, .2, -.05], [-1, 2.5, .17, .04]], joy: [[1, -.95, .24, .05], [-1, -2.2, .24, -.05]], face: 'joy' },
  bubble: { rest: [[1, -.85, .23, .05], [-1, 2.5, .15, .04]], joy: [[1, -1.05, .27, .05], [-1, -2.1, .27, -.05]], face: 'joy' },
  heart: { rest: [[1, 2.35, .19, -.05], [-1, .8, .19, .05]], joy: [[1, -.5, .24, -.06], [-1, -2.64, .24, .06]], legs: 1, face: 'swoon' },
  sun: { rest: [[1, -.35, .2, -.06], [-1, 2.55, .18, .05]], joy: [[1, -1.2, .24, .05], [-1, -1.95, .24, -.05]], face: 'grin' },
  star: { rest: [[1, -1.25, .22, .08], [-1, 1.35, .2, .17]], joy: [[1, -.12, .28, .04], [-1, 3.26, .28, -.04]], face: 'laugh' },
  gift: { rest: [[1, 1.35, .2, -.04], [-1, 1.8, .2, .04]], joy: [[1, -1.3, .27, .06], [-1, 2.7, .2, -.06]], legs: 1, face: 'joy' },
  flower: { rest: [[1, 1.8, .22, -.17], [-1, 1.34, .22, .17]], joy: [[1, -1.4, .28, .02], [-1, 1.34, .22, .17]], legs: 1, face: 'grin' }
}, POSES = ['heart', 'star', 'gift', 'bubble', 'flower', 'sun'].map(k => POSE[k]);

/* ---------- a character: drawn once into layers, then moved cheaply ---------- */
/* a very large window gets slightly coarser ink, which nobody can see and every frame is cheaper for */
const DPR = Math.min(innerWidth * innerHeight > 1.7e6 ? 1.5 : 2, devicePixelRatio || 1); let made = 0;
class Character {
  constructor(o) { Object.assign(this, { x: 0, y: 0, vx: 0, vy: 0, rot: 0, vr: 0, sq: 0, vsq: 0, joy: 0, born: 1, age: 0, alpha: 1, gx: 0, gy: 0, onGround: false, nextHop: 2 + Math.random() * 7 }, o);
    this.id = ++made; this.pts = o.points || BODY[o.body](); this.seed = this.id * 13 + 5; const ys = this.pts.map(p => p[1]); this.top = Math.min(...ys); this.pose = o.stance || POSE[o.body] || POSES[(this.id * 5) % POSES.length]; this.low = Math.max(...ys); const under = this.pts.filter(p => p[1] > this.low - .06); this.under = under.reduce((n, p) => n + p[0], 0) / under.length; this.foot = this.low + (this.pose.legs ? .13 : 0);
    this.at = fit(this.pts, o.body === 'gift' ? .1 : o.body === 'drop' ? .12 : o.points ? (this.top + this.low) / 2 - .02 : -.03); this.hand = fit(this.pts, Math.min(this.at.y + .1, this.low - .12)); this.build(); }
  get r() { return this.s * .4; }
  layer(draw) { const S = this.s * 1.9, c = can(S * DPR, S * DPR), x = c.getContext('2d'); x.setTransform(DPR, 0, 0, DPR, S / 2 * DPR, S / 2 * DPR); inColor(INK, 0, () => draw(x)); return c; }
  build() { const s = this.s, w = Math.max(1.8, s * .04), P = this.pts.map(p => [p[0] * s, p[1] * s]); this.w = w; this.P = P;
    this.wash = this.layer(c => paint(c, P, this.pal, s, this.seed));
    this.inks = [[], []]; this.papers = [[], []]; this.looks = [[], []]; }
  /* each drawing is made the first time it's needed */
  sheet(kind, j, b) { const set = kind === 'ink' ? this.inks[j] : kind === 'paper' ? this.papers[j] : this.looks[j]; return set[b] || (set[b] = this.layer(c => { const r = wobbly(1234 + this.seed, b, 977); kind === 'ink' ? this.ink(c, r, j, 1) : kind === 'paper' ? this.paper(c, r, j, 1) : this.face(c, r, j); })); }
  ink(c, r, joy, g) { const { s, w, P, hand: h } = this, st = Math.max(1, Math.round(P.length / (this.body ? 18 : this.through || 30))), y = h.y * s;
    if (this.body === 'sun') for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + .15, q = s * .45, z = s * (.45 + (.1 + (i % 2) * .05) * g); if (g > .05) pen(c, [[Math.cos(a) * q, Math.sin(a) * q], [Math.cos(a) * (q + z) / 2, Math.sin(a) * (q + z) / 2], [Math.cos(a) * z, Math.sin(a) * z]], r, w * .9); }
    pen(c, P.filter((_, i) => i % st === 0), r, w, true);
    if (this.body === 'gift') { pen(c, [[-s * .35, -s * .13], [s * .35, -s * .12]], r, w * .9); pen(c, [[0, -s * .3], [0, -s * .13]], r, w * .85); [-1, 1].forEach(d => pen(c, [[0, -s * .31], [d * s * .11, -s * .46], [d * s * .19, -s * .38], [d * s * .02, -s * .31]], r, w * .8, true)); }
    if (this.pose.legs) [-1, 1].forEach(d => { const x = this.under + d * .1, near = this.pts.filter(p => Math.abs(p[0] - x) < .08 && p[1] > 0).map(p => p[1]), y0 = (near.length ? Math.max(...near) : this.low) - .005, y1 = y0 + (this.foot - .01 - y0) * g; if (g > .2) pen(c, [[x * s, y0 * s], [(x + d * .01) * s, (y0 + y1) / 2 * s], [x * s, y1 * s], [(x + d * .07) * s, (y1 - .004) * s]], r, w); });
    if (this.pose.run && g > .2) { const at = d => { const x = this.under + d * .085, near = this.pts.filter(p => p[1] > h.y).reduce((a, b) => Math.abs(a[0] - x) < Math.abs(b[0] - x) ? a : b); return [x, near[1]]; }, [L, R] = [at(-1), at(1)], y0 = Math.max(L[1], R[1]), go = p => pen(c, p.map(q => [q[0] * s, q[1] * s]), r, w);
      go([[L[0], y0 - .01], [L[0] - .07, y0 + .09], [L[0] - .22, y0 + .08]]); go([[L[0] - .22, y0 + .08], [L[0] - .215, y0 + .12], [L[0] - .21, y0 + .155]]); go([[R[0], y0 - .01], [R[0] + .11, y0 + .05], [R[0] + .09, y0 + .18]]); go([[R[0] + .09, y0 + .18], [R[0] + .13, y0 + .18], [R[0] + .17, y0 + .18]]); }
    (joy ? this.pose.joy : this.pose.rest).forEach(([side, a, l, b]) => arm(c, (side > 0 ? h.r : h.l) * s, y, a, l * s, b * s, r, w, s, g)); }
  paper(c, r, joy, g) { cutout(c, this.P, this.s); inColor('#f6f7f9', Math.max(4, this.s * .06), () => this.ink(c, r, joy, g)); }
  face(c, r, joy) { c.translate(this.at.x * this.s, this.at.y * this.s); c.scale(this.at.k, this.at.k); FACE[joy ? this.pose.face : this.look](c, this.s, r, this.w * .85); }
  draw(c, t) {
    const S = this.s * 1.9, b = reduce ? 0 : (Math.floor(t * BOIL) + this.id) % 3, j = this.joy > 0 || this.held ? 1 : 0, br = this.born, put = (img, dx = 0, dy = 0) => c.drawImage(img, -S / 2 + dx, -S / 2 + dy, S, S);
    c.save(); c.globalAlpha = this.alpha; const go = this.stride || 0; c.translate(this.x, this.y + this.foot * this.s - Math.abs(Math.sin(this.beat || 0)) * this.s * .045 * go); c.rotate(this.rot + Math.sin(this.beat || 0) * .07 * go); const zm = this.zoom || 1; c.scale(zm * (1 + this.sq), zm * (1 - this.sq)); c.translate(0, -this.foot * this.s);
    const line = (a, w) => { c.save(); c.globalAlpha = a * this.alpha; pen(c, this.P.filter((_, i) => i % 2 === 0), wobbly(1234 + this.seed, b, 977), w, true, chalk()); c.restore(); };
    if (this.fit < 1) { line(1, 4.2 / zm); c.restore(); return; }
    if (br >= 1) { if (dark) put(this.sheet('paper', j, b)); put(this.wash); put(this.sheet('ink', j, b)); put(this.sheet('face', j, b), this.gx, this.gy); }
    else { /* coming to life: paint soaks in, the face arrives, arms grow */
      const p = this.free ? 1 : easeOut(clamp(br / .45)), f = clamp((br - .4) / .25), g = easeOut(clamp((br - .6) / .4)); c.save(); c.globalAlpha = p; const k = .7 + .3 * p; c.scale(k, k); if (dark) this.paper(c, wobbly(1234 + this.seed, b, 977), 1, g); put(this.wash); c.restore();
      if (dark && this.points && p < 1) line(1 - p, 4.2); if (br > .02 || !this.points) inColor(INK, 0, () => this.ink(c, wobbly(1234 + this.seed, b, 977), 1, g)); if (f > 0) { c.save(); c.globalAlpha = f; const q = .85 + .15 * easeOut(f); c.translate(this.at.x * this.s, this.at.y * this.s); c.scale(q, q); c.translate(-this.at.x * this.s, -this.at.y * this.s); put(this.sheet('face', 1, b)); c.restore(); } }
    c.restore(); }
  hop(v = 420) { if (!this.onGround) return; this.vy = -v; this.vx += (Math.random() - .5) * 50; this.onGround = false; this.vsq = -3; }
}

/* a character standing still somewhere on a page, redrawn only when its line changes */
function portrait(canvas, o, w, h, x = w / 2) { canvas.width = w * DPR; canvas.height = h * DPR; const c = canvas.getContext('2d'), who = [].concat(o).map(q => new Character({ born: 1, ...q })); who.forEach(q => { q.x = q.at_ ?? x; q.y = h - 6 - q.foot * q.s; });
  const draw = () => { c.setTransform(DPR, 0, 0, DPR, 0, 0); c.clearRect(0, 0, w, h); who.forEach(q => q.draw(c, performance.now() / 1000)); }; draw(); return draw; }

/* the page behind an invite link, for someone without the app */
const invite = document.getElementById('invite');
if (invite || document.getElementById('gone')) { setType(); const pair = document.getElementById('pair'); if (invite.hidden) return;
  const draw = portrait(pair, [{ body: 'heart', pal: 'heart', look: 'glad', s: 128, at_: 88 }, { body: 'bubble', pal: 'bubble', look: 'eager', s: 140, at_: 226, joy: 1 }], 320, 180); if (!reduce) setInterval(() => document.hidden || draw(), 200);
  const code = document.querySelector('.code'), digits = code.dataset.code, line = { g: [], w: 0 }; [...digits].forEach((d, i) => { const g = TYPE.digits[+d]; if (i && i % 3 === 0) line.w += 260; g.g.forEach(([k, x]) => line.g.push([k, x + line.w])); line.w += g.w; });
  code.querySelector('span').innerHTML = `<svg viewBox="-20 -820 ${line.w + 40} 920" style="width:${(line.w + 40) / 1000}em" aria-hidden="true">${lettering(line)}</svg>`;
  code.addEventListener('click', async () => { try { await navigator.clipboard.writeText(digits); code.classList.add('copied'); document.getElementById('copied').textContent = 'Code copied'; setTimeout(() => { code.classList.remove('copied'); document.getElementById('copied').textContent = ''; }, 1600); } catch { /* no clipboard: the number is still there to read */ } });
  return; }

/* ---------- the page ---------- */
const stage = document.getElementById('stage'), ctx = stage.getContext('2d'), front = document.getElementById('front'), fx = front.getContext('2d'), phone = document.getElementById('phone'), form = document.getElementById('join'), copy = document.getElementById('copy');
let landFor = ''; let settled = false; let W = 0, H = 0, V = 0, cast = [], stroke = null, ptr = { x: -99, y: -99, vx: 0, down: false, seen: false, over: true }, held = null, talk = null, box = null, flood = 0, floodTo = 0, demo = null, fade = [], drawn = 0, whim = Math.floor(Math.random() * TYPE.whims.length), small = false, before = null, shown = -1, paused = false;
/* a phone's page scrolls, so there the drawing covers the whole page and moves with it; V is the part on screen */
function size() { if (document.documentElement.classList.contains('reading')) return; const w = innerWidth, sm = w < 720, h = sm ? Math.round(links.getBoundingClientRect().bottom + scrollY) : innerHeight; if (V !== innerHeight || w !== W) { V = innerHeight; stage.width = w / 2; stage.height = V / 2; } where(); if (w === W && h === H) return;
  const drop = h - H; if (H && sm && small) cast.forEach(c => { if (c.onGround) c.y += drop; }); W = w; H = h; small = sm; front.width = W * DPR; front.height = H * DPR; front.style.height = small ? H + 'px' : ''; before = null; shown = -1; if (landFor !== W + 'x' + H) { landFor = W + 'x' + H; const el = document.getElementById('land'); if (el) el.replaceChildren(); land(); } }
/* where the phone is right now, so the sun can land on it while it's still arriving */
function where() { const b = phone.getBoundingClientRect(); box = { l: b.left, r: b.right, t: b.top + scrollY }; }
const unit = () => small ? clamp(W * .145, 50, 66) : clamp(Math.min(W * .082, H * .135), 72, 128);
const ground = () => H - (small ? 14 : 30);
/* hills in the same loose line and off-register paint */
function land() { const el = document.getElementById('land'); if (!el) return; const h = el.clientHeight, R0 = rng(7), k = small ? .8 : 1, set = el.appendChild(document.createElement('div')); set.className = dark ? 'd' : 'l'; 
  const far = x => h * (.4 - .17 * Math.sin(x / W * 4.4 + .5) - .05 * Math.sin(x / W * 11)), near = x => h * ((small ? .34 : .62) + .11 * Math.sin(x / W * 5.2 + 2.6) + .03 * Math.sin(x / W * 14)), line = (f, n) => Array.from({ length: n + 1 }, (_, i) => { const x = -30 + i / n * (W + 60); return [x, f(x)]; });
  const tufts = Array.from({ length: small ? 5 : 12 }, () => { const x = R0() * W; return [x, near(x) + 14 + R0() * h * .12]; });
  const hill = (c, f, a, b, seed) => { const e = rng(seed), p1 = e() * 6, p2 = e() * 6, pts = line(x => f(x) + (small ? 0 : 6) + (small ? 1 : 3) * Math.sin(x / 37 + p1) + (small ? 1 : 2) * Math.sin(x / 13 + p2), Math.round(W / 9)); c.beginPath(); c.moveTo(-30, h + 40); pts.forEach(q => c.lineTo(...q)); c.lineTo(W + 30, h + 40); c.closePath(); const g = c.createLinearGradient(0, h * .2, 0, h); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fill(); c.save(); c.clip(); c.globalAlpha = .5; c.strokeStyle = a; c.lineWidth = 7; if (BLUR) c.filter = 'blur(3px)'; c.beginPath(); pts.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](...q)); c.stroke(); if (BLUR) c.filter = 'none'; c.globalAlpha = .07; c.fillStyle = c.createPattern(grain(), 'repeat'); c.fillRect(0, 0, W, h); c.restore(); };
  for (let b = 0; b < (reduce ? 1 : 3); b++) { const o = can(W * DPR, h * DPR), c = o.getContext('2d'), r = wobbly(501, b, 977); o.style.height = h + 'px'; c.scale(DPR, DPR);
    inColor(dark ? '#a9b3ae' : INK, 0, () => { if (!small) { hill(c, far, ...(dark ? ['#1f3227', '#18231d'] : ['#dcefd6', '#eef7ea']), 3); pen(c, line(far, Math.round(W / 60)), r, 2 * k + .4); }
    hill(c, near, ...(dark ? ['#294634', '#1b2c22'] : ['#bfe3b9', '#def1d8']), 8); pen(c, line(near, Math.round(W / 60)), r, 2.8 * k + .3); tufts.forEach(([x, y]) => { pen(c, [[x, y], [x - 4, y - 8]], r, 1.8); pen(c, [[x + 4, y], [x + 5, y - 11]], r, 1.8); pen(c, [[x + 8, y], [x + 13, y - 7]], r, 1.8); }); }); set.append(o); } }
function start() {
  size(); const u = unit(), all = [['bubble', 'bubble', 'eager', .07, 1.1], ['heart', 'heart', 'shy', .17, .92], ['sun', 'sun', 'glad', .27, .86], ['star', 'star', 'wink', .73, .98], ['gift', 'gift', 'calm', .83, .86], ['flower', 'pink', 'brave', .93, 1.05]];
  const spots = reduce ? [.07, .165, .3, .76, .655, .885] : [.07, .17, .31, .4, .655, .885];
  (small ? [all[0], all[1], all[2], all[5]].map((a, i) => [a[0], a[1], a[2], [.13, .38, .63, .87][i], a[4] * .92]) : all.map((a, i) => [a[0], a[1], a[2], spots[i], a[4]]).filter(a => a[0] !== 'star')).forEach(([body, pal, look, at, k], i) => { const c = new Character({ body, pal, look, s: u * k, born: 1, perch: body === 'star' }); c.x = at * W; c.y = ground() - c.foot * c.s; c.onGround = true; c.rot = 0; if (!reduce) { c.wait = 99; c.alpha = .01; } cast.push(c); });
  if (reduce) { document.body.classList.add('named', 'landed', 'ready'); cueHint(); return; }
  const star = new Character({ body: 'star', pal: 'star', look: 'joy', s: u * (small ? .92 : .9), born: 0, perch: true }); star.pose = { ...star.pose, rest: STAR, joy: STAR, face: 'joy' }; star.zoom = small ? 2.3 : 2.1; star.x = W / 2; star.y = V / 2 + scrollY + star.foot * star.s * (star.zoom - 1);
  const z = star.s * star.zoom, p = BODY.star(); opening = { t: -.25, star, line: [...p, p[0], p[1]].map(q => [W / 2 + q[0] * z, V / 2 + scrollY + q[1] * z]) };
}
/* the page opens with a pencil drawing a star, which comes to life, jumps and lands on the phone as everything else arrives */
const STAR = [[1, -1.05, .26, .05], [-1, -2.1, .26, -.05]], DRAW = 1.25, LIFE = 1.05, LOOK = .3, GLIDE = 1.15, MARK = 27; let opening = null;
/* The drawing is also the loading bar. The pencil keeps pace with what's still arriving (the film and everyone's drawings), so a
   fast connection sees the usual drawing and a slow one sees a slower one. It never waits longer than WAIT. */
const WAIT = 10000; let filmIn = () => 1;
function pace(o, d) { o.from0 ??= performance.now();
  if (!o.jobs) { o.jobs = []; for (const j of [0, 1]) for (const c of cast) for (let b = 0; b < 3; b++) for (const k of dark ? ['ink', 'face', 'paper'] : ['ink', 'face']) o.jobs.push(() => c.sheet(k, j, b)); o.all = o.jobs.length || 1; }
  o.jobs.shift()?.(); const got = Math.min(filmIn(), 1 - o.jobs.length / o.all); if (got >= 1 || performance.now() - o.from0 > WAIT) o.go = true;
  if (o.go || o.t < 0 || o.t >= DRAW) return d;
  return Math.min(d * clamp((DRAW * (.12 + .88 * got) - o.t) / .2, .06, 1), Math.max(0, DRAW * .97 - o.t)); }
const brandName = document.querySelector('#brand span');
function open_(d) { const o = opening, c = o.star; o.t += pace(o, d);
  if (o.t > DRAW && !o.in) { o.in = true; c.still = true; cast.push(c); }
  if (o.in) c.born = clamp((o.t - DRAW) / LIFE);
  /* then it floats up to the corner and turns into the logo; the name comes in, then the page */
  const u = (o.t - DRAW - LIFE - LOOK) / GLIDE; if (u <= 0) return; if (!o.from) o.from = [c.x, c.y - c.foot * c.s * (c.zoom - 1), c.zoom];
  const e = u >= 1 ? 1 : u < .5 ? 4 * u ** 3 : 1 - 4 * (1 - u) ** 3, m = mark.getBoundingClientRect(), z = Math.exp(mix(Math.log(o.from[2]), Math.log(MARK / c.s), e)); c.zoom = z; c.x = mix(o.from[0], m.left + m.width / 2, e); c.y = mix(o.from[1], m.top + scrollY + m.height / 2, e) - Math.sin(Math.PI * e) * V * .03 + c.foot * c.s * (z - 1); c.joy = 1;
  /* the name is uncovered by the star as it passes, so the two never overlap */
  const b = document.body.classList, L = o.name ??= brandName.getBoundingClientRect().left; brandName.style.clipPath = u >= 1 ? '' : `inset(-20px -20px -20px ${Math.max(-20, c.x + c.s * z * .62 - L)}px)`; b.add('named');
  if (u >= .25 && !b.contains('ready')) { b.add('ready'); cueHint(); cast.forEach(q => { q.wait = 0; }); setTimeout(() => opened(), 950); } if (u >= 1 && !b.contains('landed')) { b.add('landed'); cast.splice(cast.indexOf(c), 1); before = null; opening = null; } }
/* the star beside the name, drawn like everyone else */
const mark = document.getElementById('mark'); let markBeat = '';
function drawMark(now) { const b = reduce ? 0 : Math.floor(now * BOIL) % 3, key = b + '' + dark; if (key === markBeat) return; markBeat = key; const c = mark.getContext('2d'); if (mark.width !== 192) { mark.width = mark.height = 192; }
  drawMark.q = drawMark.q || (() => { const q = new Character({ body: 'star', pal: 'star', look: 'joy', s: MARK * 3 }); q.pose = { ...q.pose, rest: STAR, joy: STAR, face: 'joy' }; q.joy = 1; return q; })();
  c.setTransform(1, 0, 0, 1, 96, 96); c.clearRect(-96, -96, 192, 192); drawMark.q.x = drawMark.q.y = 0; drawMark.q.draw(c, now); }
function openingInk(now) { const o = opening, k = clamp(o.t / DRAW), a = 1 - clamp((o.t - DRAW) / .3); if (o.t < 0 || !a) return; const l = o.line, n = k * k * (3 - 2 * k) * (l.length - 1), p = l.slice(0, Math.floor(n) + 1), f = n % 1; if (f) { const q = l[Math.floor(n)], w = l[Math.floor(n) + 1]; p.push([mix(q[0], w[0], f), mix(q[1], w[1], f)]); }
  if (p.length < 2) return; const tip = p[p.length - 1]; now.push(around(p, 18)); fx.save(); fx.globalAlpha = a; pen(fx, p.filter((_, j) => j % 2 === 0 || j === p.length - 1), rng(31 + (Math.floor(o.t * BOIL) % 3) * 17), o.star.w * o.star.zoom * .8, false, chalk()); fx.restore();
  if (o.t < DRAW) { now.push([tip[0] - 60, tip[1] - 70, 120, 90]); pencil(fx, tip[0], tip[1], o.t, 0, true); } }
/* fingers tap and scroll; only a mouse draws */
const touch = matchMedia('(hover: none)').matches;
let saidSprite = null;
/* there's no ceiling: toss someone up and a meter follows them, the screen counting as sixty feet tall */
let best = 0; const feet = n => { const g = []; let x = 0; for (const d of String(n)) { const l = TYPE.digits[+d]; l.g.forEach(([k, o]) => g.push([k, x + o + (620 - l.w) / 2])); x += 620; } x += 190; TYPE.toss.ft.g.forEach(([k, o]) => g.push([k, x + o])); return { g, w: x + TYPE.toss.ft.w }; };
function toss(c) { if (small || c.vy > -420) return; c.toss = { ft: 0 }; saidSprite = null; talk = { c, w: [feet(0)], t: 0, words: '', meter: true }; }
function measure(c) { const ft = Math.max(0, Math.round((ground() - c.y - c.foot * c.s) / V * 60)); if (ft <= c.toss.ft) return; c.toss.ft = ft; if (talk && talk.c === c && talk.meter) { talk.w = [feet(ft)]; saidSprite = null; } }
/* each height has its own lines, shuffled, and none comes back until the rest have been said */
const decks = []; function cheer(tier) { if (!decks[tier] || !decks[tier].length) decks[tier] = [...TYPE.toss.say[tier]].map(l => [Math.random(), l]).sort((a, b) => a[0] - b[0]).map(l => l[1]); return decks[tier].pop(); }
function landed(c) { const { ft } = c.toss; c.toss = null; const tier = ft >= 70 && best >= 70 && ft > best ? 5 : [25, 70, 110, 150].filter(n => ft >= n).length; best = Math.max(best, ft); if (!talk || talk.c !== c) return; const [text, line] = cheer(tier); saidSprite = null; talk = { c, w: [line, feet(ft)], t: tier ? 0 : 1.2, words: `${text} ${ft} ft` }; document.getElementById('said').textContent = talk.words; if (tier > 1) c.joy = 3; }
function say(c, index = whim++) { saidSprite = null; talk = { c, w: TYPE.whims[index % TYPE.whims.length], t: 0, words: TYPE.words[index % TYPE.words.length] }; document.getElementById('said').textContent = talk.words; }
/* everyone waits in one line: whoever has been here longest leaves when someone new arrives */
function makeRoom() { const here = cast.filter(c => !c.leaving), most = small ? 4 : 5; let over = here.length - most; here.slice(0, -1).forEach(c => { if (over > 0 && !c.held) { c.leaving = true; over--; } }); }
/* whoever lives at the top stays there; the ones you drew come along */
/* close counts: the nearest character within reach of the hand, not only the one right under it */
const REACH = 32, hit = (x, y) => { let best, near = REACH; for (const c of cast) { if (c.wait || c.leaving) continue; const d = Math.hypot(c.x - x, c.y - y) - c.r * 1.15; if (d < near) { near = d; best = c; } } return best; };

/* every color comes up once, in a shuffled order, before any comes round again */
let paints = [], lastPaint = ''; function nextPaint() { if (!paints.length) { paints = Object.keys(PAL).filter(k => !['bark', 'faded', 'grey'].includes(k)); for (let i = paints.length - 1; i; i--) { const k = Math.floor(Math.random() * (i + 1)); [paints[i], paints[k]] = [paints[k], paints[i]]; } if (paints[paints.length - 1] === lastPaint) paints.reverse(); } return lastPaint = paints.pop(); }
/* a drawn line becomes a body */
/* a faint pencil sketches a shape in the empty middle to show the page can be drawn on, until you draw one yourself: once the film has been playing a while, then only twice more */
const mouse = matchMedia('(hover: hover)').matches, SKETCH = ['heart', 'flower', 'star', 'cloud']; let sketches = 0;
function sketch(now) { if (!mouse || small || reduce || !now && (sketches > 2 || +document.body.dataset.step)) return; if (paused || ptr.down || held || stroke || flood || floodTo) { setTimeout(sketch, 1500); return; }
  const l = form.getBoundingClientRect().right, m = phone.getBoundingClientRect().left, s = clamp((m - l) * .4, 44, unit() * 1.15); if (m - l < 260) return; const n = sketches++, p = BODY[SKETCH[n % SKETCH.length]](); p.push(p[0], p[1]); demo = { t: 0, p, s, x: mix(l, m, now ? .66 : n % 2 ? .62 : .46), y: H * (n % 2 ? .5 : .36) }; }
const ghost = k => demo.p.slice(0, Math.max(3, Math.ceil(demo.p.length * k))).map(q => [demo.x + q[0] * demo.s, demo.y + q[1] * demo.s]);
function alive(raw, auto) {
  let len = 0; for (let i = 1; i < raw.length; i++) len += Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]);
  const xs = raw.map(p => p[0]), ys = raw.map(p => p[1]), l = Math.min(...xs), r = Math.max(...xs), t = Math.min(...ys), b = Math.max(...ys), big = Math.max(r - l, b - t);
  /* a loop has room inside it; a plain line doesn't, so it just fades */
  let area = 0; raw.forEach((p, i) => { const q = raw[(i + 1) % raw.length]; area += p[0] * q[1] - q[0] * p[1]; }); area = Math.abs(area) / 2;
  if (len < 90 || Math.min(r - l, b - t) < 26 || area < (r - l) * (b - t) * .22) { fade.push({ p: raw, a: 1 }); return; }
  /* as the app does it: even points all the way round and nothing averaged, so a ghost keeps its wavy hem */
  const n = 60, out = [], loop = raw.concat([raw[0]]); let tot = 0; const seg = loop.slice(1).map((p, i) => { const d = Math.hypot(p[0] - loop[i][0], p[1] - loop[i][1]); tot += d; return d; });
  for (let i = 0, k = 0, acc = 0; i < n; i++) { const want = i / n * tot; while (k < seg.length - 1 && acc + seg[k] < want) acc += seg[k++]; const u = seg[k] ? (want - acc) / seg[k] : 0; out.push([mix(loop[k][0], loop[k + 1][0], u), mix(loop[k][1], loop[k + 1][1], u)]); }
  const s = clamp(big, unit() * .6, unit() * 1.1), cx = (l + r) / 2, cy = (t + b) / 2, c = new Character({ points: out.map(p => [(p[0] - cx) / big, (p[1] - cy) / big]), pal: nextPaint(), look: FACES[(drawn * 3 + (auto ? 0 : 1)) % FACES.length], s });
  c.mine = !auto; c.x = cx; c.y = cy; c.born = reduce ? 1 : 0; c.joy = 2.4; if (!reduce && Math.abs(big / s - 1) > .02) { c.fit = 0; c.from = c.zoom = big / s; c.mid = cy; c.y = cy + c.foot * s * (c.zoom - 1); } cast.push(c); drawn++; if (!auto) document.body.classList.add('drawn');
  makeRoom();
}

/* ---------- pointer ---------- */
/* somebody standing in front of the arrow is who you meant: there are other ways to move on, and only one way to pick them up */
const inFront = (el, x, y) => { const c = el && el.closest && el.closest('#hint') && hit(x, y); return !!c && Math.hypot(c.x - x, c.y - y) < c.r * 1.25; }; let tookTap = false;
const onPage = e => inFront(e.target, e.clientX, e.pageY) || !e.target.closest('a,button,input,form,dialog,#phone');
addEventListener('pointermove', e => { ptr.vx = mix(ptr.vx, e.clientX - ptr.x, .3); ptr.x = e.clientX; ptr.y = e.pageY; ptr.seen = e.pointerType === 'mouse'; ptr.over = onPage(e); aim(e.target);
  if (held) { path.push([performance.now(), ptr.x, ptr.y]); if (path.length > 12) path.shift(); held.tx = ptr.x; held.ty = ptr.y; if (!held.told && Math.hypot(held.from[0] - ptr.x, held.from[1] - ptr.y) >= 8) { held.told = true; say(held); } } else if (stroke) { const l = stroke[stroke.length - 1]; if (Math.hypot(l[0] - ptr.x, l[1] - ptr.y) > 3) stroke.push([ptr.x, ptr.y]); } });
addEventListener('pointerdown', e => { tookTap = loaded && !e.button && inFront(e.target, e.clientX, e.pageY); if (!onPage(e) || e.button || !loaded) return; if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); if (e.pointerType === 'touch' && !hit(e.clientX, e.pageY)) return; ptr.x = e.clientX; ptr.y = e.pageY; ptr.down = true; if (demo) { demo = null; setTimeout(sketch, 26000); } const c = hit(ptr.x, ptr.y); if (c) { held = c; c.held = true; path = [[performance.now(), ptr.x, ptr.y]]; document.body.classList.add('holding'); c.tx = ptr.x; c.ty = ptr.y; c.from = [ptr.x, ptr.y]; c.told = false; } else stroke = [[ptr.x, ptr.y]]; e.preventDefault(); });
/* it leaves at the quickest your hand went just before letting go, even if the cursor then hit the top of the screen */
let path = [], loaded = false;
function fling(c) { const now = performance.now(), q = path.filter(p => now - p[0] < 170); let top = 0; for (let i = 0; i < q.length; i++) for (let k = i + 1; k < q.length; k++) { const d = (q[k][0] - q[i][0]) / 1000; if (d < .024) continue; const vx = (q[k][1] - q[i][1]) / d, vy = (q[k][2] - q[i][2]) / d, v = Math.hypot(vx, vy); if (v > top) { top = v; c.vx = vx; c.vy = vy; } } }
const up = () => { ptr.down = false; if (held) { setTimeout(() => { if (!held) document.body.classList.remove('holding'); }, 500); held.held = false; held.joy = 1.6; if (Math.hypot(held.from[0] - ptr.x, held.from[1] - ptr.y) < 8) { held.onGround = true; held.hop(460); say(held); } else { fling(held); toss(held); } held = null; } if (stroke) { const s = stroke; stroke = null; if (s.length > 2) alive(s); } };
addEventListener('pointerup', up); addEventListener('pointercancel', up);
/* a finger on a character picks it up; anywhere else it scrolls the page */
addEventListener('touchstart', e => { const t = e.touches[0]; if (e.cancelable && e.touches.length === 1 && onPage(e) && hit(t.clientX, t.pageY)) e.preventDefault(); }, { passive: false }); document.addEventListener('pointerleave', () => { ptr.seen = false; aim(); });

/* ---------- motion ---------- */
/* Everyone on the grass takes little walks, one at a time. They stay between their neighbors and on their own side of the arrow, and stop for a hand or a conversation. */
const onGrass = () => !opening && settled && !floodTo && (!small || scrollY + V > H - 160);
function stroll(c, d) {
  if (reduce) return; c.rest ??= .6 + Math.random() * 5;
  const near = ptr.seen && Math.hypot(ptr.x - c.x, ptr.y - c.y) < c.r * 1.7, still = c.leaving || !onGrass() || !c.onGround || c.y + c.foot * c.s < ground() - 4 || near || talk && talk.c === c;
  if (still) c.go = null;
  else if (c.go != null) { const left = c.go - c.x; c.walked += d; if (Math.abs(left) < 3 || c.walked > 7) { c.go = null; c.rest = 1.5 + Math.random() * 4; } else c.vx = mix(c.vx, Math.sign(left) * c.s * .62 * clamp(Math.abs(left) / (c.s * .3), .25, 1), Math.min(1, d * 7)); }
  else if ((c.rest -= d) < 0) { c.rest = .5 + Math.random(); if (!cast.some(q => q.go != null)) { let lo = c.s * .8, hi = W - c.s * .8; if (!small) { if (c.x < W / 2) hi = W / 2 - 70 - c.r; else lo = W / 2 + 70 + c.r; } for (const q of cast) if (q !== c && !q.leaving) { const gap = (c.r + q.r) * 1.5; if (q.x > c.x) hi = Math.min(hi, q.x - gap); else lo = Math.max(lo, q.x + gap); }
    const to = lo + Math.random() * (hi - lo), far = clamp(to - c.x, -c.s * 2.6, c.s * 2.6); if (hi > lo && Math.abs(far) > c.s * .35) { c.go = c.x + far; c.walked = 0; } } }
  c.stride = (c.stride || 0) + ((c.go != null ? 1 : 0) - (c.stride || 0)) * Math.min(1, d * 9); if (c.stride < .01) { c.stride = 0; c.beat = 0; } else c.beat = (c.beat || 0) + d * 9;
}
function step(d, t) {
  if (opening) open_(d); if (!settled) where();
  for (const c of cast) {
    if (c.still) continue;
    if (c.wait > 0) { c.wait = Math.max(0, c.wait - d); continue; }
    if (c.free && c.born < 1) { c.born = Math.min(1, c.born + d * .85); const u = clamp((c.born - .42) / .5); c.zoom = mix(c.free, 1, u * u * (3 - 2 * u)); }
    else if (c.fit < 1) { c.fit = Math.min(1, c.fit + d / .5); const u = c.fit; c.zoom = mix(c.from, 1, u < .5 ? 4 * u ** 3 : 1 - 4 * (1 - u) ** 3); c.y = c.mid + c.foot * c.s * (c.zoom - 1); continue; }
    else if (c.born < 1) { c.born = Math.min(1, c.born + d / 1.5); if (c.born >= 1) c.vy = -260; continue; }
    /* what you drew stays a while, then fades to leave room for the next one */
    if (!c.leaving && c.alpha < 1) c.alpha = Math.min(1, c.alpha + d / .8);
    if (c.leaving) c.alpha = Math.max(0, c.alpha - d / .7);
    c.joy = Math.max(0, c.joy - d); const gx = clamp((ptr.x - c.x) / 260, -1, 1) * c.s * .035, gy = clamp((ptr.y - c.y) / 260, -1, 1) * c.s * .03, on = ptr.seen && !c.held ? 1 : 0, ahead = c.go != null ? Math.sign(c.go - c.x) * c.s * .035 : gx * on, look = Math.abs(ahead - c.gx) + Math.abs(gy * on - c.gy); if (look > .6) shown = -1; c.gx += (ahead - c.gx) * Math.min(1, d * 8); c.gy += (gy * on - c.gy) * Math.min(1, d * 8);
    const foot = c.foot * c.s;
    if (c.held) { const nx = mix(c.x, c.tx, Math.min(1, d * 18)), ny = mix(c.y, c.ty, Math.min(1, d * 18)); c.vx = mix(c.vx, (nx - c.x) / d, .4); c.vy = mix(c.vy, (ny - c.y) / d, .4); c.x = nx; c.y = ny; c.rot += (clamp(c.vx / 1600, -.5, .5) - c.rot) * Math.min(1, d * 10); c.onGround = false; continue; }
    if (c.fly) { c.fly[1] += d; const u = clamp(c.fly[1] / c.fly[2]); c.zoom = mix(c.fly[0], 1, u * u * (3 - 2 * u)); if (u >= 1) { c.fly = null; c.zoom = 1; c.vx = 0; } }
    c.vx = clamp(c.vx, -1500, 1500); c.vy = clamp(c.vy + 2600 * d, c.toss ? -Math.sqrt(5200 * 2.7 * V) : c.rides ? -2400 : -1200, c.toss ? 2300 : 1700); if (c.toss) measure(c); c.x += c.vx * d; c.y += c.vy * d; c.onGround = false;
    let floor = ground(); if (!(c.mine && away())) if (c.perch && c.x > box.l + 8 && c.x < box.r - 8 && c.y + foot - c.vy * d <= box.t + 14 || c.rides && c.vy >= 0 && c.x > box.l && c.x < box.r) floor = box.t + 3;
    if (c.y + foot >= floor) { c.y = floor - foot; if (c.toss) landed(c); if (c.vy > 130) { c.vsq = Math.min(7, c.vy / 160); c.vy *= c.perch ? -.16 : -.42; if (c.perch) { c.vr = 0; c.vx *= .2; c.vsq = Math.min(4, c.vsq); } else c.vr = c.vx * .0008; } else { c.vy = 0; c.onGround = true; } c.vx *= Math.pow(c.vy ? .2 : .004, d); }
    const edge = c.s * (small ? .6 : .74); if (c.x < edge) { c.x = edge; if (c.vx < -160) c.vsq = 3; c.vx = Math.abs(c.vx) * .6; c.vr = c.vx * .0006; } if (c.x > W - edge) { c.x = W - edge; if (c.vx > 160) c.vsq = 3; c.vx = -Math.abs(c.vx) * .6; c.vr = c.vx * .0006; }
    c.vr = clamp(c.vr, -.12, .12); c.rot = clamp(c.rot + c.vr * d * 60, -.8, .8); c.vr *= Math.pow(.02, d); c.rot += -c.rot * Math.min(1, d * 6); c.vsq += (-c.sq * 320 - c.vsq * 20) * d; c.sq = clamp(c.sq + c.vsq * d, -.14, .16);
    stroll(c, d);
    if (!reduce && (c.nextHop -= d) < 0 && c.go == null) { c.nextHop = 4 + Math.random() * 9; if (floodTo) { c.nextHop = .4 + Math.random() * .5; c.hop(170 + Math.random() * 190); } else if (c.onGround) sway(c); }
  }
  /* solid to each other: anyone overlapping is moved straight apart, a few times over so a crowd settles too */
  for (let pass = 0; pass < 3; pass++) for (let i = 0; i < cast.length; i++) for (let k = i + 1; k < cast.length; k++) { const a = cast[i], b = cast[k]; if (a.wait || b.wait || a.leaving || b.leaving || Math.abs(a.y - b.y) > (a.r + b.r) * 1.15) continue;
    const dx = b.x - a.x || .1, gap = (a.r + b.r) * 1.42 - Math.abs(dx); if (gap <= 0) continue; const way = Math.sign(dx), wall = a.s * .6, fixA = a.held || a.x <= wall + 1 && way > 0, fixB = b.held || b.x >= W - b.s * .6 - 1 && way > 0, move = Math.min(gap, 900 * d) * way; a.x -= fixA ? 0 : fixB ? move : move / 2; b.x += fixB ? 0 : fixA ? move : move / 2;
    const push = (a.vx - b.vx) * way; if (push > 0) { const m = (a.vx + b.vx) / 2; if (!a.held) a.vx = m; if (!b.held) b.vx = m; } }
  cast = cast.filter(c => c.alpha > 0 && c.y < H + 400); fade = fade.filter(f => (f.a -= d * 2) > 0);
  flood += clamp(floodTo - flood, -d / 1.1, d / 1.3); if (talk && talk.meter) { talk.t = Math.min(talk.t + d, 1); if (!talk.c.toss || talk.c.leaving) talk = null; } else if (talk && (talk.t += d) > (talk.life || 4.2)) talk = null;
}
function words(c, lines, x, y, px, lead) { c.fillStyle = INK; lines.forEach((l, i) => { c.save(); c.translate(x - l.w * px / 2000, y + i * lead); c.scale(px / 1000, px / 1000); c.fill(outline(l)); c.restore(); }); }
/* the meter keeps one width while its number climbs */
const meterWidth = q => q.meter ? 620 * 3 + 190 + TYPE.toss.ft.w : 0;
/* the bubble is drawn three times, then only placed */
function bubble(c, t) {
  const { c: who, w } = talk, a = clamp(talk.t / .18) * clamp(((talk.life || 4.2) - talk.t) / .25), px = small ? 14 : talk.meter ? 20 : 16, lead = px * 1.25, bw = Math.max(meterWidth(talk), ...w.map(l => l.w)) * px / 1000 + 36, bh = lead * w.length + 22, under = talk.meter, top = under ? who.y + who.foot * who.s + 24 : who.y + who.top * who.s - 22 - bh;
  const x = clamp(who.x, bw / 2 + 12, W - bw / 2 - 12), y = Math.max(under ? 74 : 12, top), k = .92 + .08 * easeOut(clamp(talk.t / .25)), tip = Math.round(clamp(who.x - x, -bw / 2 + 26, bw / 2 - 26) / 6) * 6, M = 34, b = reduce ? 0 : Math.floor(t * BOIL) % 3;
  if (!saidSprite || saidSprite.tip !== tip) saidSprite = { tip, at: [] };
  const img = saidSprite.at[b] || (saidSprite.at[b] = (() => { const o = can((bw + M * 2) * DPR, (bh + M * 2) * DPR), q2 = o.getContext('2d'); q2.scale(DPR, DPR); q2.translate(bw / 2 + M, M);
    const p = [], L = -bw / 2, R = bw / 2, q = 13, put = (...v) => p.push(v); put(L + q, 0); if (under) { put(tip - 9, 0); put(tip - 5, -1); put(tip, -11); put(tip + 3, -10); put(tip + 6, 0); } else { put(-bw / 6, -1); put(bw / 6, 1); } put(R - q, 0); put(R - 2, 3); put(R, q); put(R, bh - q); put(R - 2, bh - 3); put(R - q, bh); if (!under) { put(tip + 12, bh); put(tip + 8, bh + 1); put(tip, bh + 12); put(tip - 3, bh + 11); put(tip - 5, bh); } put(L + q, bh); put(L + 2, bh - 3); put(L, bh - q); put(L, q); put(L + 2, 3);
    smooth(q2, p); q2.fillStyle = '#fff'; q2.shadowColor = 'rgba(21,22,26,.10)'; q2.shadowBlur = 18 * DPR; q2.shadowOffsetY = 6 * DPR; q2.fill(); q2.shadowColor = 'transparent'; pen(q2, p, wobbly(77, b, 31), 1.9, true); words(q2, w, 0, 11 + px * .92, px, lead); return o; })());
  c.save(); c.globalAlpha = a; c.translate(x + tip, y + bh + 12); c.scale(k, k); c.drawImage(img, -tip - bw / 2 - M, -bh - 12 - M, bw + M * 2, bh + M * 2); c.restore(); return [x - bw / 2 - M, y - M, bw + M * 2, bh + M * 2]; }
function pencil(c, x, y, t, tilt, down) { const r = wobbly(9, reduce ? 0 : Math.floor(t * BOIL) % 3, 53); c.save(); c.translate(x, y); c.rotate(.62 + tilt + (down ? .08 : 0)); const w = 6.5, top = -46; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, -14); c.lineTo(w, top); c.lineTo(-w, top); c.lineTo(-w, -14); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.fillStyle = '#FFC94D'; c.fillRect(-w + 1.5, top + 8, w * 2 + 1, 26); c.fillStyle = '#FF9EA6'; c.fillRect(-w + 1, top + 1, w * 2, 7);
  pen(c, [[0, 0], [w, -14], [w, -30], [w, top], [0, top - 2], [-w, top], [-w, -30], [-w, -14]], r, 1.9, true); pen(c, [[-w, -14], [0, -12], [w, -14]], r, 1.5); pen(c, [[-w, top + 8], [w, top + 8]], r, 1.5); c.beginPath(); c.moveTo(0, 0); c.lineTo(2.6, -5.5); c.lineTo(-2.6, -5.5); c.fillStyle = INK; c.fill(); c.restore(); }
/* hands in the same loose line as everyone else: one stroke around the fingers, open at the wrist, over a bit of paint */
const HAND = {
  hand: [[[-5, 14], [-7, 8], [-13, 3.5], [-14, -.5], [-10.5, -1.5], [-7, 1.5], [-8, -7], [-7.8, -12.5], [-5, -13.5], [-3.9, -9], [-3.1, -2.5], [-2.6, -11], [-2, -16.5], [1, -17.2], [2, -12], [2, -3.5], [4, -10.5], [5.6, -15], [8.2, -14.4], [7.6, -8.5], [6.4, -1.5], [9.6, -6.5], [12.2, -9], [13.6, -7], [11.6, -.5], [10, 6], [7, 14]], []],
  rest: [[[-6, 14], [-8, 7.5], [-12.4, 3.8], [-12.6, .4], [-9.4, -.4], [-7.2, 1.6], [-7.6, -5], [-6.8, -9], [-4.2, -9.4], [-3, -6], [-2.6, -2.6], [-2.4, -8], [-1.3, -11.8], [1.4, -12], [2.4, -8], [2.5, -2.8], [3.1, -7.6], [4.4, -10.8], [6.8, -10.2], [7.2, -6], [6.9, -1.6], [8.1, -4.8], [9.8, -7.2], [12, -6], [11.4, -.6], [10, 6], [7.4, 14]], []],
  fist: [[[-6, 13], [-8, 6.5], [-12, 3.5], [-11.4, -.5], [-7.4, .4], [-7.2, -4.6], [-4.4, -6.6], [-1.6, -4.8], [0, -7.6], [3, -7.4], [4, -4.8], [6.2, -6.4], [8.8, -5.4], [9.2, -2.8], [11.6, -2.6], [12.8, .6], [11, 6.5], [7, 13]], [[[-1.6, -4], [-1.7, .4]], [[4, -4], [3.9, .8]], [[8.9, -2.4], [8.6, 1.6]]]],
  point: [[[-5, 28], [-7.4, 20], [-11.6, 15], [-10.4, 11.4], [-6.4, 13.4], [-3.8, 15], [-3.6, 7], [-3, 1.4], [0, 0], [2.6, 1.6], [2.9, 7], [3, 11.6], [6, 9.8], [8, 12.2], [10.6, 11.4], [12.2, 14.2], [14.4, 14.4], [15, 18.4], [12.8, 23], [9.6, 28]], [[[7.8, 12.8], [7.6, 16.4]], [[12, 14.8], [11.6, 18]]]]
};
/* while it waits on a sheet, its fingers drum: each one lifts in turn, from the little finger in */
const TIPS = [[21, 23], [16, 19], [11, 14], [6, 9]];
function hand(c, x, y, b, which, press = 0, tap = -1) { let [line, marks] = HAND[which]; const r = wobbly(21, b, 53); if (tap >= 0) line = line.map(([a, d], i) => i >= TIPS[tap][0] && i <= TIPS[tap][1] ? [a, d - 3] : [a, d]); if (press) { const dip = q => q.map(([a, d]) => [a, d < 13 && Math.abs(a) < 4.5 ? d + (13 - d) * .5 * press : d + press * 1.2]); line = dip(line); marks = marks.map(dip); }
  if (press === 1) [[-1.9, 1], [-1.57, 1.15], [-1.24, 1]].forEach(([a, l]) => pen(c, [[x + Math.cos(a) * 7, y + 5 + Math.sin(a) * 9], [x + Math.cos(a) * (7 + 5 * l), y + 5 + Math.sin(a) * (9 + 6 * l)]], r, 1.9, false, chalk()));
  c.save(); c.translate(x, y); c.rotate(which === 'point' ? -.14 : -.1); c.scale(.94, .94);
  smooth(c, line); c.fillStyle = '#A9714B'; c.fill(); c.save(); c.translate(1.8, 1.6); c.globalAlpha = .75; smooth(c, line.map(([a, d]) => [a * .94 + .4, d * .96])); c.fillStyle = '#8E5A39'; c.fill(); c.restore();
  pen(c, line, r, 2.1); marks.forEach(m => pen(c, m, r, 1.6)); c.restore(); }
/* a highlighter, for dragging over text: its tip sits exactly where the highlight ends */
function marker(c, x, y, b) { const r = wobbly(33, b, 53), at = q => q.map(([u, v]) => [x + (u * .72 + v * .69), y + (-u * .69 + v * .72)]), fill = (q, col) => { smooth(c, at(q)); c.fillStyle = col; c.fill(); };
  const barrel = [[11, -5.4], [20, -5.8], [35, -5.4], [37, -2], [37, 2.2], [35, 5.2], [20, 5.6], [11, 5.2]], tip = [[0, -1.2], [4.6, -3.4], [11, -3.8], [11, 3.6], [5, 3.2], [1.4, 2.2]];
  fill(barrel.map(([u, v]) => [u + 1.6, v + 1]), '#FFD257'); fill(tip, '#F5B82E'); pen(c, at(tip), r, 1.8, false, chalk()); pen(c, at([...barrel, barrel[0]]), r, 2.1, false, chalk()); pen(c, at([[29, -5.2], [29.4, 0], [29, 5.2]]), r, 1.6, false, chalk()); }
function wash(c, p, t) { /* paint from the edges in, like finishing a whim */
  const hyp = Math.hypot(W, V) / 2; [['#FFE3A6', 1.12, 3], ['#FFCB63', 1, 11], ['#FFB347', .9, 23]].forEach(([col, lead, seed], i) => { const q = 1 - clamp(p * lead * 1.16), n = 46; c.beginPath(); c.rect(-20, -20, W + 40, V + 40); if (q > 0) { const h = ring(n, a => { const e = Math.min(W / 2 / Math.max(.001, Math.abs(Math.cos(a))), V / 2 / Math.max(.001, Math.abs(Math.sin(a)))), k = mix(e, hyp * .55, 1 - q) * q * 1.12 * (1 + .05 * Math.sin(a * 5 + seed + t * .6) + .03 * Math.sin(a * 11 + seed * 2)); return [W / 2 + Math.cos(a) * k, V / 2 + Math.sin(a) * k]; }); const P = j => h[(j + n) % n]; c.moveTo((P(0)[0] + P(1)[0]) / 2, (P(0)[1] + P(1)[1]) / 2); for (let j = 1; j <= n; j++) c.quadraticCurveTo(P(j)[0], P(j)[1], (P(j)[0] + P(j + 1)[0]) / 2, (P(j)[1] + P(j + 1)[1]) / 2); c.closePath(); } c.globalAlpha = [.92, .85, .85][i] * clamp(p * 8); const g = c.createLinearGradient(i === 1 ? W : 0, 0, i === 1 ? 0 : W * .7, V); g.addColorStop(0, col); g.addColorStop(.55, ['#FFD98A', '#FFE0A0', '#FFC468'][i]); g.addColorStop(1, ['#FFB765', '#FFC56B', '#FFA64D'][i]); c.fillStyle = g; c.fill('evenodd'); }); c.globalAlpha = 1; }

/* ---------- cursor: its own small canvas, moved by the browser, so following the mouse redraws nothing ---------- */
const cursor = document.getElementById('cursor'), kx = cursor.getContext('2d'), CUR = 110, sprites = {}; cursor.width = cursor.height = CUR * DPR; let kind = '', kindShown = '', rail = null;
let marking = false, stirred = 0;
function aim(target) { if (target) { ptr.target = target; stirred = performance.now() / 1000; } const el = ptr.target; kind = !ptr.seen || (el && el.closest && el.closest('input')) ? '' : held || (rail && rail.grab) ? 'fist' : marking && !getSelection().isCollapsed ? 'marker' : inFront(el, ptr.x, ptr.y) ? 'hand' : el && el.closest && el.closest('a,button,#phone') ? 'point' : !loaded ? 'rest' : ptr.over && !stroke && !ptr.down && hit(ptr.x, ptr.y) ? 'hand' : ptr.over ? 'pencil' : el && el.closest && el.closest('dialog') ? 'rest' : 'pencil'; cursor.style.display = kind ? 'block' : 'none'; if (kind) cursor.style.transform = `translate(${ptr.x - CUR / 2}px,${ptr.y - CUR / 2 - 6}px)`; if (kind) pose(performance.now() / 1000); }
/* the finger goes down, stays while the button is held (or a beat), and comes back up */
let pressed = -9, lifted = -9; addEventListener('pointerdown', e => { marking = e.pointerType === 'mouse' && !!e.target.closest('#sheet .text') && !e.target.closest('a,button,input'); pressed = performance.now() / 1000; lifted = 1e9; }, true); ['pointerup', 'pointercancel'].forEach(n => addEventListener(n, () => { marking = false; lifted = Math.max(performance.now() / 1000, pressed + .17); aim(); }, true));
function pose(t) { const down = kind !== 'point' || t > lifted + .06 ? 0 : t < pressed + .05 || t > lifted ? .5 : 1, b = reduce ? 0 : Math.floor(t * BOIL) % 3, still = t - stirred - 1.8, tap = kind !== 'rest' || reduce || still < 0 || still % 2.6 > .44 ? -1 : Math.floor(still % 2.6 / .11), key = kind + b + (down || '') + (tap < 0 ? '' : 'tap' + tap) + (kind === 'marker' && dark ? 'd' : ''); if (!kind || key === kindShown) return; kindShown = key;
  const img = sprites[key] || (sprites[key] = (() => { const o = can(CUR * DPR, CUR * DPR), c = o.getContext('2d'), m = CUR / 2; c.scale(DPR, DPR); kind === 'pencil' ? pencil(c, m, m + 6, b / 5 + .01, 0, false) : kind === 'marker' ? marker(c, m, m + 6, b) : hand(c, m, m + 6, b, kind, down, tap); return o; })());
  kx.clearRect(0, 0, cursor.width, cursor.height); kx.drawImage(img, 0, 0); }

/* ---------- one frame: nothing is drawn unless something moved, and then only where it was and where it is ---------- */
let last = 0;
const moving = c => c.wait > 0 || c.go != null || c.stride > 0 || c.alpha < 1 || c.born < 1 || c.held || c.leaving || !c.onGround || Math.abs(c.vx) > 3 || Math.abs(c.vsq) > .04 || Math.abs(c.rot) > .004;
const around = (p, m) => { let l = 1e9, t = 1e9, r = -1e9, b = -1e9; for (const q of p) { l = Math.min(l, q[0]); r = Math.max(r, q[0]); t = Math.min(t, q[1]); b = Math.max(b, q[1]); } return [l - m, t - m, r - l + m * 2, b - t + m * 2]; };
function frame(ms) {
  requestAnimationFrame(frame); if (paused) { pose(ms / 1000); return; }
  const t = ms / 1000, d = Math.min(.033, t - last || .016), beat = reduce ? 0 : Math.floor(t * 5); last = t; step(d, t); pose(t);
  if (demo) { demo.t += d / 2.1; if (demo.t >= 1.9) { demo = null; setTimeout(sketch, 26000); } }
  const wet = flood > 0; if (wet || stage.dataset.wet) { ctx.setTransform(.5, 0, 0, .5, 0, 0); ctx.clearRect(0, 0, W, H); if (wet) wash(ctx, flood, t); stage.dataset.wet = wet ? '1' : ''; stage.style.display = wet ? 'block' : 'none'; }
  const busy = opening || !settled || stroke || demo || fade.length || held || (talk && (talk.t < .3 || talk.t > (talk.life || 4.2) - .3)) || !talk !== !saidShown || cast.some(moving); if (!busy && beat === shown) return; drew++; shown = beat; saidShown = talk;
  fx.setTransform(DPR, 0, 0, DPR, 0, 0); if (before) before.forEach(q => fx.clearRect(q[0] - 2, q[1] - 2, q[2] + 4, q[3] + 4)); else fx.clearRect(0, 0, W, H); const now = [];
  for (const c of cast) if (!c.wait) { const q = c.s * (c.onGround && !c.held && Math.abs(c.rot) < .1 ? 1.16 : 1.75) * Math.max(1, c.zoom || 1), up = c.s * (Math.max(1, c.zoom || 1) - 1); now.push([c.x - q, c.y - q - up, q * 2, q * 2 + up]); if (c.onGround && !c.held) { fx.fillStyle = `rgba(21,22,26,${.05 * c.alpha})`; fx.beginPath(); fx.ellipse(c.x, c.y + c.foot * c.s + 2, c.s * .34, 4, 0, 0, 7); fx.fill(); } }
  for (const c of cast) if (!c.wait) { if (c.alpha > .01) c.draw(fx, t); }
  if (opening) openingInk(now);
  const inkLine = (p, a, col = chalk()) => { if (p.length < 2) return; now.push(around(p, 14)); const q = p.length > 5 ? p.filter((_, i) => i % 2 === 0 || i === p.length - 1) : p, draw = c => pen(c, q, rng(41 + (beat % 3) * 17), 4.2, false, col); if (a >= 1) return draw(fx);
    /* a line is many short pieces, so it's drawn whole and then faded, or every overlap would show as a dot */
    const xs = p.map(v => v[0]), ys = p.map(v => v[1]), l = Math.min(...xs) - 14, y0 = Math.min(...ys) - 14, w = Math.max(...xs) - l + 14, h = Math.max(...ys) - y0 + 14, o = can(Math.ceil(w * DPR), Math.ceil(h * DPR)), c = o.getContext('2d'); c.scale(DPR, DPR); c.translate(-l, -y0); draw(c); fx.save(); fx.globalAlpha = Math.max(0, a); fx.drawImage(o, l, y0, o.width / DPR, o.height / DPR); fx.restore(); };
  if (demo) { const k = clamp(demo.t), g = ghost(k * k * (3 - 2 * k)), e = g[g.length - 1]; inkLine(g, clamp((1.9 - demo.t) / .5), dark ? '#5d626e' : '#b4b8c2');
    if (demo.t < 1.3) { now.push([e[0] - 60, e[1] - 70, 120, 90]); fx.save(); fx.globalAlpha = .55 * clamp(demo.t * 8) * clamp((1.3 - demo.t) / .2); pencil(fx, e[0], e[1], t, 0, true); fx.restore(); } }
  fade.forEach(f => inkLine(f.p, f.a)); if (stroke) inkLine(stroke, 1);
  if (talk) now.push(bubble(fx, t));
  before = now; }
let saidShown = null, drew = 0;

setType();

/* ---------- light and dark: a box with the sun or the moon in it ----------
   Tap it and the floor swings open, whoever is inside drops out and joins everyone else, then the roof opens for the other one. */
let readStudy = () => {}, repaint = () => {}, swapFilm = () => {}, warmFilm = () => {}, opened = () => {};
/* the focus ring is for people moving around with a keyboard, never for a tap */
addEventListener('keydown', e => { if (e.key === 'Tab' || e.key.startsWith('Arrow')) root.dataset.keys = ''; }, true); addEventListener('pointerdown', () => { delete root.dataset.keys; }, true);
const sky = document.getElementById('sky'), box2 = sky && sky.querySelector('canvas'), BW = 38, BH = 32, CW = 104, CH = 128, CY = 58; let doors = null, boxBeat = -1;
function setDark(on) { dark = on; root.dataset.theme = on ? 'dark' : 'light'; shown = -1; before = null; const el = document.getElementById('land'); if (el && !el.querySelector(on ? '.d' : '.l')) land(); repaint(); swapFilm(); if (sky) { sky.setAttribute('aria-pressed', on); boxBeat = -1; } }
const MINI = { sun: 18, moon: 27 }, minis = {}; function mini(kind, b) { const key = kind + b + dark; return minis[key] || (minis[key] = (() => { const z = MINI[kind], o = can(48 * 3, 48 * 3), c = o.getContext('2d'), P = BODY[kind]().map(p => [(p[0] - (kind === 'moon' ? .02 : 0)) * z, p[1] * z]); c.setTransform(3, 0, 0, 3, 72, 72); if (dark) cutout(c, P, z); paint(c, P, kind, z, 9); pen(c, P.filter((_, i) => i % 2 === 0), wobbly(70, b, 977), kind === 'sun' ? 1.8 : 2, true, INK);
  if (kind === 'sun') { const q = wobbly(90, b, 977); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .2, l = i % 2 ? 13.2 : 14; pen(c, [[Math.cos(a) * 10.6, Math.sin(a) * 10.6], [Math.cos(a) * l, Math.sin(a) * l]], q, 1.7, false, chalk()); } }
  return o; })()); }
function drawBox(now) { const beat = reduce ? 0 : Math.floor(now * BOIL) % 3; if (!doors && beat === boxBeat) return; boxBeat = beat; const c = box2.getContext('2d'), k = Math.min(3, Math.max(2, devicePixelRatio || 1)); if (box2.width !== CW * k) { box2.width = CW * k; box2.height = CH * k; }
  c.setTransform(k, 0, 0, k, CW / 2 * k, CY * k); c.clearRect(-CW, -CH, CW * 2, CH * 2); const t = doors ? now - doors.t : 0, part = (a, b) => { const u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u); }, springy = (a, b) => { const u = clamp((t - a) / (b - a)); return u >= 1 ? 1 : 1 - Math.pow(1 - u, 3) * Math.cos(u * 7); };
  let floor = 0, roof = 0, kind = dark ? 'moon' : 'sun', y = 0, sq = 0, a = 1;
  if (doors) { floor = springy(0, .34) - part(.62, .8); roof = springy(.74, 1.02) - part(1.42, 1.6);
    if (!doors.out) { kind = doors.from; const f = Math.max(0, t - .12); y = 1500 * f * f / 2; if (y > BH * .75) { doors.out = true; release(doors.from, y); } }
    if (doors.out) { kind = doors.to; const f = t - .92; if (f < 0) a = 0; else { const T = Math.sqrt(2 * 52 / 1500), h = f < T ? -52 + 750 * f * f : -Math.abs(Math.sin((f - T) * 14)) * 7 * Math.exp(-(f - T) * 7); y = h; a = clamp(f / .1); if (f > T) sq = .16 * Math.exp(-(f - T) * 10) * Math.cos((f - T) * 24); } }
    if (t > 1.75) doors = null; }
  if (a > 0) { c.save(); c.globalAlpha = a; c.translate(0, y + 11); c.scale(1 + sq, 1 - sq); c.drawImage(mini(kind, beat), -24, -35, 48, 48); c.restore(); }
  const r = wobbly(300, beat, 977), w = BW / 2, h = BH / 2, ink = chalk(), flap = (x, yy, dir, open, down) => { const g = Math.PI * .66 * open, L = w; pen(c, [[x, yy], [x + dir * Math.cos(g) * L * .5, yy + down * Math.sin(g) * L * .5], [x + dir * Math.cos(g) * L, yy + down * Math.sin(g) * L]], r, 2.3, false, ink); };
  pen(c, [[-w, -h], [-w - .6, 0], [-w, h]], r, 2.3, false, ink); pen(c, [[w, -h], [w + .5, 0], [w, h]], r, 2.3, false, ink); flap(-w, h, 1, floor, 1); flap(w, h, -1, floor, 1); flap(-w, -h, 1, roof, -1); flap(w, -h, -1, roof, -1); }
function release(kind, drop) { setDark(kind === 'sun'); const b = sky.getBoundingClientRect(), s = unit() * (kind === 'sun' ? .86 : .95), c = new Character({ body: kind, pal: kind, look: kind === 'sun' ? 'glad' : 'calm', s, born: .42 }); c.free = c.zoom = MINI[kind] / s; c.x = b.left + b.width / 2; c.y = b.top + scrollY + b.height / 2 + drop - c.foot * s * (1 - c.zoom); c.vy = 600; c.vx = -60 - Math.random() * 160; c.joy = 1.6;
  cast.push(c); makeRoom(); }
if (sky) { sky.addEventListener('click', () => { if (doors) return; const from = dark ? 'moon' : 'sun', to = dark ? 'sun' : 'moon'; try { localStorage.theme = dark ? 'light' : 'dark'; } catch { /* private window */ } if (reduce) { setDark(!dark); return; } warmFilm(); doors = { t: performance.now() / 1000, from, to }; });
  const tick = ms => { requestAnimationFrame(tick); drawBox(ms / 1000); drawMark(ms / 1000); }; requestAnimationFrame(tick); }


/* ---------- the menu ---------- */
const more = document.getElementById('more'), links = document.getElementById('links'), menu = open => { links.classList.toggle('open', open); more.setAttribute('aria-expanded', open); };
more.addEventListener('click', () => menu(!links.classList.contains('open'))); addEventListener('pointerdown', e => { if (!e.target.closest('#more,#links,#shade')) menu(false); }, true); document.getElementById('shade').addEventListener('click', () => menu(false)); addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });

/* ---------- sheets: Why Whims, support, privacy, terms ---------- */
/* waits for the sheet's first frame, so a slow phone doesn't skip the way up */
function riseUp(el, by = '100%') { if (reduce) return; el.style.transition = 'none'; el.style.transform = `translateY(${by})`; const go = () => { const up = el.animate([{ transform: `translateY(${by})` }, { transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.22,1,.32,1)' }); el.style.transform = ''; up.onfinish = () => { el.style.transition = ''; }; }; requestAnimationFrame(() => requestAnimationFrame(go)); }
/* takes you to the email box, wherever the page is scrolled to */
function toJoin() { goHome(); form.classList.remove('here'); void form.offsetWidth; form.classList.add('here'); if (small) form.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' }); input.focus({ preventScroll: true }); }
const sheet = document.getElementById('sheet'); let closeSheet = () => {};
if (sheet) { const who = (body, pal, look, x, y, z, joy = 0, stance) => { const q = new Character({ body, pal, look, s: z, joy: joy ? 1 : 0, stance }); q.x = x; q.y = y; return q; };
  const box4 = (c, v, r, w) => v.slice(1).forEach((b, i) => pen(c, [v[i], [(v[i][0] + b[0]) / 2, (v[i][1] + b[1]) / 2], b], r, w));
  const shape = (c, v, fill) => { c.beginPath(); v.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...p)); c.closePath(); c.fillStyle = fill; c.fill(); }, page = () => dark ? '#1c1e23' : '#fafafb';
  const KIND = who('heart', 'heart', 'glad', 116, 142, 124, 1), perch = q => [-1, 1].map(d => q.P.filter(p => p[0] * d > 0).reduce((a, b) => b[1] < a[1] ? b : a)).map(p => [p[0] + q.x, p[1] + q.y]);
  /* painted on its own sheet, as the characters are, so its grain never cuts through what's under it */
  const BLUE = KIND.layer(c => { c.scale(KIND.s * 1.9 / 236, KIND.s * 1.9 / 236); paint(c, [[-33, -46], [0, -48], [34, -45], [36, -22], [35, 1], [0, 3], [-31, 1], [-33, -22]], 'sky', 74, 4); });
  /* dead and off: a dull grey wash and no color left */
  const wash2 = (size, f) => { const o = can(size * 3, size * 3), c = o.getContext('2d'); c.scale(3, 3); c.translate(size / 2, size / 2); f(c); return o; };
  const DEAD = wash2(120, c => paint(c, [[-20, -41], [0, -44], [20, -41], [23, 0], [20, 41], [0, 44], [-20, 41], [-23, 0]], 'grey', 60, 6));
  /* small painted flowers, each on its own sheet so the grain stays inside it */
  const petals = {}, bloom = (c, x, y, z, pal, r, w) => { const P = polar(30, a => z * (.84 + .24 * Math.cos(a * 5))); petals[pal + z] ??= wash2(z * 4, q => paint(q, P, pal, z * 2, 3)); const at = P.map(q => [q[0] + x, q[1] + y]); smooth(c, at); c.fillStyle = '#fff'; c.fill(); c.drawImage(petals[pal + z], x - z * 2, y - z * 2, z * 4, z * 4); pen(c, at, r, w, true); dot(c, x, y, z * .18, r); };
  const limb = (c, p, r) => { pen(c, p, r, 4.2); const [x, y] = p[p.length - 1], h = ring(9, a => [x + Math.cos(a) * 5.6, y + Math.sin(a) * 5.6]); smooth(c, h); c.fillStyle = '#fff'; c.fill(); pen(c, h, r, 3.8, true); };
  /* what they hold is black ink on its own white paper at night, cut out like they are */
  const onPaper = (c, f) => { if (dark) inColor('#f6f7f9', 5, f); inColor(INK, 0, f); };
  const turned = (c, q, deg, joy = 1) => { q.joy = joy; c.save(); c.translate(q.x, q.y); c.rotate(deg * Math.PI / 180); c.translate(-q.x, -q.y); q.draw(c, performance.now() / 1000); c.restore(); };
  const NONE = { rest: [], joy: [] }, STAR = ring(36, (a, i) => { const t = a + Math.PI / 4, R = (.27 + .25 * Math.abs(Math.cos(2 * t)) ** 2.2) * (1 + .04 * Math.sin(t * 3)); return [Math.cos(t - .15) * R, Math.sin(t - .15) * R]; });
  const star = (x, y, size, face, stance) => { const q = new Character({ points: STAR, through: 18, pal: 'star', look: 'glad', s: size * 124, born: 1, joy: 1, stance: { ...NONE, ...stance, face } }); q.at = { ...q.at, x: 0, y: 0, k: 1 }; q.x = x * 200; q.y = y * 200; return q; };
  const heartAt2 = (c, r) => { const P = BODY.heart().map(q => [187 + q[0] * 24, 46 + q[1] * 24]); smooth(c, P); c.fillStyle = PAL.heart[1]; c.globalAlpha *= .55; c.fill(); c.globalAlpha = 1; pen(c, P.filter((_, i) => i % 2 === 0), r, 2.4, true); };
  const STEP = { run: star(.46, .5, .8, 'glad', { run: 1 }), think: star(.35, .66, .8, 'relieved', { joy: [[1, 1.35, .2, -.16], [-1, Math.PI - 1.35, .2, .16]] }),
    heart: who('heart', 'heart', 'glad', 140, 45, 50, 1, { joy: [[1, -1.1, .26, .05], [-1, Math.PI + 1.1, .26, -.05]], face: 'glad' }),
    proud: star(.5, .71, .62, 'proud', { joy: [[1, -1.1, .3, .06], [-1, -2.04, .3, -.06]] }), moon: who('moon', 'moon', 'wink', 30, 132, 66, 0, { rest: [], joy: [], face: 'wink' }), ghost: who('ghost', 'mint', 'eager', 168, 132, 66, 1, { rest: [], joy: [], face: 'giddy' }) };
  const ART = {
    crowd: [420, 100, [who('bubble', 'bubble', 'eager', 48, 56, 78, 1), who('ghost', 'mint', 'wink', 130, 46, 76), who('sun', 'sun', 'glad', 210, 54, 72, 1), who('heart', 'heart', 'shy', 290, 46, 78), who('flower', 'pink', 'glad', 372, 54, 76, 1)]],
    /* one tells the other how it went: the flower they gave somebody is in the bubble */
    sharing: [345, 226, [who('drop', 'sky', 'giddy', 78, 160, 104, 1, { joy: [[1, -.75, .24, .05], [-1, 2.5, .17, .04]], face: 'giddy' }), who('bubble', 'leaf', 'glad', 268, 160, 112, 1, { joy: [[1, -1.05, .27, .05], [-1, -2.1, .27, -.05]], face: 'laughing' })], null, (c, r) => { const B = [[112, 14], [168, 10], [222, 15], [230, 46], [222, 78], [176, 83], [140, 82], [118, 100], [120, 80], [104, 46]]; smooth(c, B); c.fillStyle = dark ? '#f6f7f9' : page(); c.fill(); if (dark) inColor('#f6f7f9', 5, () => pen(c, B, r, 3.4, true)); inColor(INK, 0, () => { box4(c, [[152, 72], [153, 58], [152, 46]], r, 2.6); bloom(c, 152, 36, 15, 'pink', r, 2.8); heartAt2(c, r); pen(c, B, r, 3.4, true); }); }],
    /* the flap is up behind him, and the front of the envelope hides everything below his middle */
    thankYou: [230, 226, [who('cloud', 'gift', 'glad', 115, 126, 128, 1, { joy: [[1, -1.05, .25, .05], [-1, -2.1, .25, -.05]], face: 'glad' })], (c, r) => { const flap = [[22, 122], [115, 20], [208, 122]]; shape(c, [...flap, [115, 162]], dark ? '#262930' : '#eceef2'); box4(c, flap, r, 3.8); },
      (c, r) => { const L = [22, 120], F = [115, 160], R = [208, 121], br = [207, 214], bl = [23, 215]; shape(c, [L, F, R, br, bl], page()); box4(c, [L, bl, br, R, F, L], r, 4.2); box4(c, [bl, [90, 148]], r, 3.2); box4(c, [br, [140, 148]], r, 3.2); }],
    /* an open notebook: a few lines on one page, the feeling they drew on the other */
    writing: [230, 226, [who('moon', 'sun', 'glad', 115, 88, 132, 1, { joy: [[1, -1.05, .25, .05], [-1, -2.1, .25, -.05]], face: 'glad' })], null, (c, r) => { const L = [14, 130], S = [115, 146], R = [216, 128], br = [214, 200], bs = [115, 217], bl = [16, 202]; shape(c, [L, S, R, br, bs, bl], page()); box4(c, [L, S, R, br, bs, bl, L], r, 4.2); box4(c, [S, bs], r, 3.2);
      [[56, 0], [60, 16], [34, 32]].forEach(([w, y]) => pen(c, [[34, 154 + y], [34 + w / 2, 156 + y + w * .08], [34 + w, 154 + y + w * .16]], r, 2.8)); pen(c, ring(12, a => [166 + Math.cos(a) * 20, 174 + Math.sin(a) * 19]), r, 3, true); [159, 172].forEach(x => pen(c, [[x, 168], [x, 171]], r, 3.6)); pen(c, [[157, 179], [166, 185], [174, 178]], r, 2.8); }],
    /* two strangers talking, and a phone standing off to one side with a dead battery */
    strangers: [400, 226, [who('star', 'star', 'wink', 84, 158, 116), who('ghost', 'bubble', 'glad', 238, 156, 104)], (c, r) => { pen(c, [[24, 18], [80, 14], [132, 18], [138, 44], [132, 70], [104, 74], [92, 92], [82, 74], [26, 70], [18, 44]], r, 3.4, true); pen(c, [[42, 38], [78, 36], [112, 39]], r, 3); pen(c, [[42, 53], [66, 52], [88, 54]], r, 3);
      c.save(); c.translate(350, 160); c.rotate(.07); const RX = 23, RY = 44, Q = 13, P = [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]].flatMap(([x, y, a]) => [0, 30, 60, 90].map(d => [x * (RX - Q) + Math.cos((a + d) * Math.PI / 180) * Q, y * (RY - Q) + Math.sin((a + d) * Math.PI / 180) * Q])), lines = () => { pen(c, P, r, 3.2, true); pen(c, [[-5, -33], [0, -33], [5, -33]], r, 5.5); [-8.5, 8.5].forEach(x => { pen(c, [[x - 4, -10], [x, -6], [x + 4, -2]], r, 2.4); pen(c, [[x + 4, -10], [x, -6], [x - 4, -2]], r, 2.4); }); pen(c, [[-6, 10], [0, 9.5], [6, 10]], r, 2.4); }; if (dark) inColor('#f6f7f9', 6, lines); shape(c, P, '#f6f7f9'); c.drawImage(DEAD, -60, -60, 120, 120); inColor('#6f737b', 0, lines); c.restore(); }],
    /* the present leans the way his head does, so it rests on both sides of the heart */
    kindActs: [230, 232, [KIND], null, (c, r) => { const [a, b] = perch(KIND), t = Math.atan2(b[1] - a[1], b[0] - a[0]); c.save(); c.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); c.rotate(t); c.translate(0, -4.5);
      const box = [[-33, -34], [33, -34], [33, 0], [-33, 0]], lid = [[-39, -47], [39, -47], [39, -34], [-39, -34]], bow = d => [[0, -47], [d * 11, -63], [d * 19, -56], [0, -47]];
      const lines = () => { box4(c, [box[0], box[3], box[2], box[1]], r, 3.6); box4(c, [...lid, lid[0]], r, 3.6); box4(c, [[0, -47], [0, 0]], r, 3); [-1, 1].forEach(d => pen(c, bow(d), r, 3)); };
      if (dark) inColor('#f6f7f9', 6, lines); [box, lid].forEach(v => shape(c, v, dark ? '#f6f7f9' : page())); c.drawImage(BLUE, -118, -118, 236, 236); inColor(INK, 0, lines); c.restore(); }],
    variety: [310, 170, [who('bubble', 'leaf', 'glad', 62, 108, 86, 1), who('bubble', 'faded', 'calm', 164, 118, 70, 0, { rest: [[1, 1.0, .14, .03], [-1, 2.1, .14, -.03]] }), who('bubble', 'grey', 'asleep', 248, 125, 58, 0, { rest: [[1, 1.1, .13, .03], [-1, 2.0, .13, -.03]] })],
      (c, r) => [[261, 87, 8], [272, 70, 11]].forEach(([x, y, z]) => box4(c, [[x, y], [x + z, y], [x, y + z], [x + z, y + z]], r, 2.4))],
    /* the three from onboarding (StepPicture.swift), on a sheet 200 across */
    step1: [200, 200, [], (c, r) => { const k = dark ? '#a9adb5' : '#8a8d94'; [[70, 52, 50, 74, 34, 96], [100, 52, 100, 70, 100, 92], [130, 52, 150, 74, 166, 96]].forEach(([a, b, d, f, g, h]) => pen(c, [[a, b], [(a + d) / 2, (b + f) / 2 + 3], [d, f], [g, h]], r, 3, false, k)); },
      (c, r) => { onPaper(c, () => { const B = [[30, 8], [100, 6], [170, 9], [171, 50], [100, 52], [29, 50]]; shape(c, B, '#fff'); box4(c, [...B, B[0]], r, 3.6); pen(c, [[46, 23], [100, 21], [154, 23]], r, 4); pen(c, [[62, 37], [100, 36], [138, 37]], r, 4); }); turned(c, STEP.moon, 0); turned(c, STEP.ghost, 0); turned(c, STEP.proud, 0); }],
    step2: [200, 200, [], null, (c, r) => { turned(c, STEP.run, 7); inColor(chalk(), 0, () => [[14, 72, 18], [10, 94, 22], [16, 116, 12]].forEach(([x, y, l]) => pen(c, [[x, y], [x + l / 2, y - .8], [x + l, y]], r, 3.4)));
      onPaper(c, () => { [[154, 46, 'star'], [182, 42, 'mint'], [170, 22, 'pink']].forEach(([x, y, p]) => { pen(c, [[170, 92], [170, 66], [x, y + 10]], r, 3.2); bloom(c, x, y, 14, p, r, 3.2); }); limb(c, [[126, 100], [148, 108], [169, 84]], r); limb(c, [[58, 102], [40, 114], [36, 134]], r); }); }],
    step3: [200, 200, [], null, (c, r) => { turned(c, STEP.think, -5); const F = [[.51, .13], [.66, .065], [.82, .085], [.915, .2], [.865, .34], [.71, .4], [.55, .36], [.475, .25]], cloud = F.flatMap((a, i) => { const b = F[(i + 1) % 8]; return [0, .25, .5, .75].map(u => { const x = mix(a[0], b[0], u), y = mix(a[1], b[1], u), o = .05 * Math.sin(u * Math.PI) / Math.max(.01, Math.hypot(x - .7, y - .23)); return [(x + (x - .7) * o) * 200, (y + (y - .23) * o) * 200]; }); });
      onPaper(c, () => { [[cloud, 3.8], [ring(9, a => [120 + Math.cos(a) * 4.8, 93 + Math.sin(a) * 4.8]), 3.4], [ring(9, a => [111 + Math.cos(a) * 3, 104 + Math.sin(a) * 3]), 3.4]].forEach(([p, w]) => { smooth(c, p); c.fillStyle = '#fff'; c.fill(); pen(c, p, r, w, true); }); }); turned(c, STEP.heart, 4, 1); }],
    bye: [150, 138, [who('star', 'star', 'glad', 75, 66, 100, 1, POSE.flower)]] };
  const paper = sheet.querySelector('.paper'), text = sheet.querySelector('.text'), home = document.body.dataset.title || document.title; let arts = [], beat = 0, path = '';
  function dress() { arts = [...text.querySelectorAll('canvas.art')].map((el, n) => { const [w, h, cast2, under, over] = ART[el.dataset.art], K = Math.max(2, DPR), c = el.getContext('2d'); el.width = w * K; el.height = h * K; el.style.setProperty('--ar', w + '/' + h);
    return () => { const t = performance.now() / 1000, b = reduce ? 0 : Math.floor(t * BOIL) % 3; c.setTransform(K, 0, 0, K, 0, 0); c.clearRect(0, 0, w, h); inColor(chalk(), 0, () => { if (under) under(c, wobbly(77 + n * 9, b, 977)); cast2.forEach(q => q.draw(c, t)); if (over) over(c, wobbly(33 + n * 9, b, 977)); }); }; }); arts.forEach(f => f()); }
  repaint = () => arts.forEach(f => f());
  /* the first screen ends partway into the next section, so there's clearly more below */
  function peek() { const next = text.querySelector('.how'); if (!next) return; next.style.marginTop = ''; if (small) return; const top = next.getBoundingClientRect().top - text.getBoundingClientRect().top, free = parseFloat(getComputedStyle(next).marginTop); next.style.marginTop = clamp(free + paper.clientHeight - 132 - top, 28, 110) + 'px'; }
  /* our own scroll bar: a slim line you can also drag */
  const bar = sheet.querySelector('.bar'), room = () => paper.scrollHeight - paper.clientHeight; let quiet = 0; rail = { grab: null };
  function slide(e) { const H1 = paper.clientHeight - 40, more = room(), len = Math.max(44, H1 * paper.clientHeight / paper.scrollHeight); bar.hidden = more < 8; bar.style.height = len + 'px'; bar.style.transform = `translateY(${20 + (H1 - len) * clamp(paper.scrollTop / Math.max(1, more))}px)`; if (e) bar.classList.add('on'); clearTimeout(quiet); quiet = setTimeout(() => bar.classList.remove('on'), 900); }
  paper.addEventListener('scroll', slide, { passive: true }); addEventListener('resize', () => { if (sheet.open) { peek(); slide(); } });
  bar.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); bar.setPointerCapture(e.pointerId); rail.grab = [e.clientY, paper.scrollTop]; aim(); });
  bar.addEventListener('pointermove', e => { if (rail.grab) paper.scrollTop = rail.grab[1] + (e.clientY - rail.grab[0]) * room() / (paper.clientHeight - 40 - bar.offsetHeight); });
  ['pointerup', 'pointercancel'].forEach(n => bar.addEventListener(n, () => { rail.grab = null; aim(); }));
  /* on a phone the page behind holds still and Safari scrolls the sheet itself */
  let kept = 0; const reading = () => root.classList.contains('reading');
  function hold() { if (!small || reading()) return; kept = scrollY; root.style.setProperty('--gap', Math.round(innerHeight * .06) + 'px'); root.classList.add('reading'); }
  function letGo() { if (!reading()) return; const read = scrollY; root.classList.remove('reading'); scrollTo(0, kept); paper.scrollTop = read; size(); }
  let still = 0; function rise(html, name, at) { still = performance.now() + 800; menu(false); path = at; sheet.querySelectorAll('.head a').forEach(a => a.getAttribute('href') === at ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); if (html !== null) text.innerHTML = html; document.title = name; dress(); sheet.classList.remove('down'); const fresh = !sheet.open; if (fresh) { count('readMore'); root.style.setProperty('--y', scrollY + 'px'); paused = true; film.pause(); hold(); sheet.showModal(); sheet.append(cursor); } /* switching pages starts the new one at its top, but the row of links stays under your thumb */ if (reading()) scrollTo(0, fresh ? 0 : Math.min(scrollY, paper.offsetTop)); if (paper.scrollTop) paper.scrollTop = 0; peek(); slide(); if (fresh) riseUp(paper, small ? innerHeight + 'px' : '100%'); clearInterval(beat); if (!reduce && arts.length) beat = setInterval(() => { if (performance.now() > still) repaint(); }, 200); }
  function lower() { if (!sheet.open || sheet.classList.contains('down')) return; letGo(); sheet.classList.add('down'); clearInterval(beat); document.title = home; setTimeout(() => { sheet.close(); paused = false; if (!reduce) playFilm().catch(() => {}); document.body.append(cursor); sheet.classList.remove('down'); paper.style.transform = ''; }, reduce ? 0 : 300); }
  /* closing puts the address back too, so Back and the close button agree */
  const leave = closeSheet = () => { if (history.state && history.state.sheet) history.back(); else { history.replaceState(null, '', '/'); lower(); } };
  const pages2 = {}, fetchPage = at => pages2[at] || (pages2[at] = fetch(at).then(q => { if (!q.ok) throw 0; return q.text(); }).then(h => { const d = new DOMParser().parseFromString(h, 'text/html'); return [d.querySelector('#sheet .text').innerHTML, d.title]; }).catch(e => { delete pages2[at]; throw e; }));
  readStudy = key => fetchPage('/why/').then(([html, name]) => { history.pushState({ sheet: '/why/' }, '', '/why/'); rise(html, name, '/why/'); setTimeout(() => { const s = text.querySelector(`[data-art=${key}]`); if (s) s.closest('section').scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' }); }, reduce ? 0 : 420); }).catch(() => { location.href = '/why/'; });
  const SHEETS = ['/why/', '/support/', '/privacy/', '/terms/'], open = (at, push) => fetchPage(at).then(([html, name]) => { const was = sheet.open && path !== at; if (push) { if (sheet.open) history.replaceState(history.state, '', at); else history.pushState({ sheet: at }, '', at); } rise(html, name, at); if (was && !reduce) text.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' }); }).catch(() => { location.href = at; });
  document.addEventListener('pointerover', e => { const a = e.target.closest && e.target.closest('a[href]'); if (a && SHEETS.includes(a.getAttribute('href'))) fetchPage(a.getAttribute('href')).catch(() => {}); });
  document.addEventListener('click', e => { const a = e.target.closest('a[href]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; const to = a.getAttribute('href'); if (SHEETS.includes(to)) { e.preventDefault(); open(to, true); }
    else if (sheet.contains(a) && to[0] === '#') { e.preventDefault(); if (to === '#join') { sheet.addEventListener('close', () => requestAnimationFrame(toJoin), { once: true }); leave(); } else text.querySelector(to).scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); } });
  addEventListener('popstate', () => { const at = location.pathname; if (SHEETS.includes(at)) open(at); else lower(); });
  sheet.addEventListener('cancel', e => { e.preventDefault(); leave(); }); sheet.addEventListener('click', e => { if (e.target === sheet || e.target.closest('.x')) leave(); });
  /* on a phone, pull it down from the top to close */
  let from = null, pull = 0; paper.addEventListener('touchstart', e => { from = (reading() ? scrollY : paper.scrollTop) <= 0 ? e.touches[0].clientY : null; pull = 0; }, { passive: true });
  paper.addEventListener('touchmove', e => { if (from === null) return; pull = e.touches[0].clientY - from; if (pull <= 0) { from = null; paper.style.transform = ''; return; } if (e.cancelable) e.preventDefault(); paper.style.transition = 'none'; paper.style.transform = `translateY(${pull}px)`; }, { passive: false });
  paper.addEventListener('touchend', () => { paper.style.transition = ''; if (from === null) return; if (pull > 90) leave(); else paper.style.transform = ''; from = null; });
  if (document.body.dataset.sheet) setTimeout(() => rise(null, document.title, location.pathname)); }

/* ---------- the list ---------- */
const input = form.querySelector('input[type=email]'), note = document.getElementById('note'), tell = m => { note.textContent = m; };
function hooray() { if (small) scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); document.body.classList.add('joined'); document.getElementById('status').textContent = OUT ? "You're subscribed. We'll email you when there's news." : "You're on the list. We'll email you when Whims is ready."; floodTo = 1; talk = null; cast.forEach((c, i) => { c.joy = 7; setTimeout(() => c.hop(640), 250 + i * 90); }); setTimeout(() => { floodTo = 0; document.body.classList.remove('joined'); form.reset(); }, 4400); }
/* the same box on the page and at the end of the sheet */
async function join(f, tell, done) { tell(''); const field = f.querySelector('input[type=email]'), email = field.value.trim(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { tell('Check your email address.'); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); field.focus(); return; }
  if (f.website.value || f.classList.contains('busy')) return; f.classList.add('busy');
  try { const r = await fetch(form.dataset.url, { method: 'POST', headers: { 'content-type': 'application/json', apikey: form.dataset.key }, body: JSON.stringify({ address: email }) }); if (!r.ok) throw 0; count('joined'); field.blur(); f.reset(); done(); }
  catch { tell("That didn't go through. Try again."); } f.classList.remove('busy'); }
form.addEventListener('submit', e => { e.preventDefault(); join(form, tell, hooray); });
sheet.addEventListener('submit', e => { e.preventDefault(); const f = e.target; join(f, m => { f.nextElementSibling.textContent = m; }, () => { closeSheet(); setTimeout(hooray, reduce ? 0 : 420); }); });

/* a slow lean; both feet stay on the ground */
const sway = c => { c.vr = (Math.random() < .5 ? -1 : 1) * .012; c.nextHop = 5 + Math.random() * 8; };
/* the word in the middle of the sentence, and whoever it belongs to */
const slots = [...document.querySelectorAll('.word')]; let at = 0;
/* the first word holds until the page has faded in, so everyone starts on the same one */
let seen1st = 0; if (!reduce) setInterval(() => { if (document.hidden || floodTo || paused || away() || !document.body.classList.contains('ready') || !seen1st++) return; slots[at].classList.remove('on'); at = (at + 1) % slots.length; slots[at].classList.add('on'); }, 1450);

/* ---------- the phone's film ---------- */
let onward = () => {}, away = () => false, goHome = () => {}, clipsTurn = () => {}; const playFilm = () => away() ? Promise.resolve() : film.play();
phone.addEventListener('click', () => onward()); phone.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onward(); } });

/* the film waits for the page, so the words and characters are never held up by it */
const films = [...phone.querySelectorAll('.screen > video')], load = v => { if (!v.src) { v.preload = 'auto'; v.src = v.dataset.src; } return v; }; let begun = false, film = load(films[+dark]); film.classList.add('on');
/* how much of the film is in: 1 once the rest will arrive before it's needed. Some phones only fetch a film once it's asked to play. */
{ const v = film, t0 = performance.now(); let most = 0, grew = t0, asked = false, skip = false;
  const rewind = () => { if (!begun) { v.pause(); v.currentTime = 0; } };
  filmIn = () => { const now = performance.now(), D = v.duration, E = v.buffered.length ? v.buffered.end(v.buffered.length - 1) : 0; if (E > most) { most = E; grew = now; }
    if (skip || v.error) return 1;
    if (!asked && now - t0 > 700 && v.readyState < 3) { asked = true; v.play().then(() => { if (!begun) v.pause(); }).catch(e => { if (e.name !== 'NotAllowedError') return; const q = new Image(); q.onload = q.onerror = () => { skip = true; }; q.src = v.dataset.src.replace('.mp4', '.webp'); }); }
    if (!D || !E) return 0; const left = (D - E) / (E / Math.max(1, now - t0)) / 1000; if (E > D - .3 || (E > 3 && left < D * .6) || (v.readyState === 4 && now - grew > 1500)) { if (asked && v.currentTime) rewind(); skip = true; return 1; } return Math.min(.95, E / D); }; }
/* it starts from its first screen, once the phone has landed and the words are in */
const still = () => { const v = film, go = () => { v.currentTime = .8; }; if (v.readyState) go(); else v.addEventListener('loadedmetadata', go, { once: true }); };
/* a phone saving its battery won't start a film by itself, so a moving picture of it plays until the first touch, which may start the real one */
let stand = null; const standIn = () => { if (!stand) { stand = new Image(); stand.alt = ''; stand.className = 'stand'; phone.querySelector('.screen').append(stand); } stand.src = film.dataset.src.replace('.mp4', '.webp'); };
films.forEach(v => v.addEventListener('playing', () => { if (stand && v === film) { stand.remove(); stand = null; } }));
for (const k of ['touchend', 'click']) addEventListener(k, () => { if (stand && !paused && begun) playFilm().catch(() => {}); }, { passive: true });
/* the film opens on an empty screen and fades in by itself */
const roll = () => { if (reduce) return; if (!paused) playFilm().catch(e => { if (e.name === 'NotAllowedError') standIn(); }); }; opened = () => { if (!begun) { begun = true; roll(); setTimeout(sketch, 9000); } };
/* both films run in step, so light and dark can cross over in the same half second as the page */
const warm = () => { const v = load(films[+!dark]), go = () => { v.currentTime = film.currentTime; if (!reduce && !paused && !away()) v.play().catch(() => {}); }; if (v.readyState) go(); else v.addEventListener('loadedmetadata', go, { once: true }); };
warmFilm = warm; setTimeout(() => load(films[+!dark]), 7000);
swapFilm = () => { clipsTurn(); const old = film, v = film = load(films[+dark]); if (v === old) return; if (v.readyState && Math.abs(v.currentTime - old.currentTime) > .12) v.currentTime = old.currentTime; if (!reduce && !paused && !away()) v.play().catch(() => { if (stand) standIn(); }); if (reduce) still(); v.classList.add('on'); old.classList.remove('on'); setTimeout(() => film === old || old.pause(), 600); };
/* on a phone the page holds still at the top until everything has come in */
{ const hold = e => { if (e.cancelable && !e.target.closest('dialog')) e.preventDefault(); }, free = () => { root.classList.remove('held'); removeEventListener('touchmove', hold); }, last = opened;
  if (innerWidth < 720 && !reduce) { history.scrollRestoration = 'manual'; scrollTo(0, 0); root.classList.add('held'); addEventListener('touchmove', hold, { passive: false }); setTimeout(free, WAIT + 5000); }
  // nothing can be clicked, tabbed to or drawn on until it can be seen
  const wake = () => { document.querySelectorAll('body > [inert], .header > [inert]').forEach(e => { e.inert = false; }); loaded = true; root.classList.add('open'); };
  opened = () => { last(); free(); wake(); aim(); if (location.hash === '#join') { form.classList.add('here'); if (!touch) input.focus(); } }; }
addEventListener('resize', size); start(); const settle = () => { if (settled) return; settled = true; document.body.classList.add('settled'); size(); cast.forEach(c => { c.rides = false; }); };
phone.addEventListener('transitionend', e => { if (e.target === phone) settle(); }); if (reduce) { settle(); still(); } if (!opening) setTimeout(() => opened(), 1050); requestAnimationFrame(frame);
/* ---------- how it works, one section at a time ---------- */
/* one flick is one section. A trackpad keeps gliding after your fingers leave, so once a flick has moved the page it has to die down and clearly pick up again, or turn around, to count as another. Feed it each wheel event; it answers 1, -1 or 0 */
const flicks = () => { let dir = 0, last = -1e9, recent = [], armed = true, sum = 0, back = 0, peak = 0, low = 1e9, fell = false, fresh = false, rising = 0;
  const calm = d => { dir = d; recent = []; armed = true; sum = 0; back = 0; };
  return (by, at) => { let d = Math.sign(by); const gap = at - last; if (!d) return 0; last = at; if (gap > 400) calm(d);
    if (d !== dir) { back += Math.abs(by); if (back < 14) return 0; by = back * d; calm(d); } else back = 0;
    /* speed over the last few events, so one uneven one can't fool it */
    /* after a pause, start measuring again: a new flick speeds up from here, a glide only slows down */
    if (!armed && gap > 45) { recent = []; low = 1e9; rising = 0; fell = fresh = true; }
    recent.push([at, Math.abs(by), gap > 45 ? 16 : gap]); if (recent.length > 4) recent.shift(); const speed = recent.reduce((n, q) => n + q[1], 0) / Math.max(16 * .5 * recent.length, recent.reduce((n, q) => n + q[2], 0));
    if (!armed) { peak = Math.max(peak, speed); if (speed < peak * .55) fell = true; if (fell) { low = Math.min(low, speed); rising = speed > (fresh ? low * 1.35 + .08 : low * 1.7 + .22) ? rising + 1 : 0; if (rising > 1 || rising && speed > low * 3 + .5) { armed = true; sum = 0; } } if (!armed) return 0; }
    sum += Math.abs(by); if (sum < 12) return 0; armed = false; peak = speed; low = 1e9; fell = fresh = false; rising = 0; sum = 0; return dir; }; };
const how = document.getElementById('how'), dots = [...document.querySelectorAll('#dots button')], bits = [...document.querySelectorAll('.bit')], cta = document.getElementById('cta'), hint = document.getElementById('hint'); let at_ = 0;
const both = el => [...el.querySelectorAll('video')], ready2 = v => { if (!v.src) { v.preload = 'auto'; v.src = v.dataset.src; } }, seen2 = el => el.querySelector(dark ? '.da' : '.li'), playing = new Set();
/* with less movement asked for, each clip rests on the screen that says the most */
const REST_AT = [.3, .94, .8, .4], rest = v => { const go = () => { v.currentTime = v.duration * REST_AT[clips.indexOf(v.closest('.clip'))]; }; if (v.readyState) go(); else v.addEventListener('loadedmetadata', go, { once: true }); };
/* only the one you can see plays: the light clip or the dark one */
const playIn = (el, again) => { playing.add(el); ready2(seen2(el)); const v = seen2(el); if (reduce) return rest(v); if (again) try { v.currentTime = 0; } catch { /* not loaded yet */ } if (!reduce) v.play().catch(() => {}); }, stopIn = el => { playing.delete(el); both(el).forEach(v => v.pause()); };
clipsTurn = () => playing.forEach(el => { const v = seen2(el), old = both(el).find(o => o !== v); ready2(v); if (reduce) return rest(v); if (!v.paused) return; try { v.currentTime = old.currentTime; } catch { /* not loaded yet */ } if (!reduce) v.play().catch(() => {}); setTimeout(() => seen2(el) === v && old.pause(), 1400); });

/* ---------- the characters act each step out, on a small stage 340 by 190. Tap them and they do something ---------- */
const SW = 340, SH = 190, PADX = 34, PADY = 19, FLOOR = 166, ease = (t, a, b) => { const u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u); }, pop = (t, a, d = .45) => { const u = clamp((t - a) / d); return u >= 1 ? 1 : u <= 0 ? 0 : 1 - Math.pow(1 - u, 3) * Math.cos(u * 5); }, bounce = (t, a, h = 9) => Math.sin(Math.PI * clamp((t - a) / .34)) * h;
const actor = (body, pal, look, s, stance) => new Character({ body, pal, look, s, born: 1, ...(stance ? { stance } : {}) });
/* feet on the floor; a walk is a small waddle */
const pose2 = (c, q, x, t, { joy = 0, walk = 0, up = 0, zoom = 1, alpha = 1, tilt = 0 } = {}) => { q.x = x; q.y = FLOOR - q.foot * q.s - up - Math.abs(Math.sin(t * 9)) * 4 * walk; q.rot = Math.sin(t * 9) * .06 * walk + tilt; q.joy = joy ? 1 : 0; q.zoom = zoom; q.alpha = alpha; q.sq = .015 * Math.sin(t * 2.2 + q.id); c.fillStyle = `rgba(21,22,26,${.06 * alpha})`; c.beginPath(); c.ellipse(x, FLOOR + 1, q.s * .32, 3, 0, 0, 7); c.fill(); q.draw(c, t); };
/* where a hand really is, so whatever it holds stays in it */
const handOf = (q, n) => { const [side, a, l] = (q.joy ? q.pose.joy : q.pose.rest)[n], h = q.hand, s = q.s, r = l * s + s * .031, x = (side > 0 ? h.r : h.l) * s + Math.cos(a) * r, y = (h.y - q.foot) * s + Math.sin(a) * r, k = q.zoom * (1 + q.sq), v = q.zoom * (1 - q.sq), c = Math.cos(q.rot), d = Math.sin(q.rot); return [q.x + x * k * c - y * v * d, q.y + q.foot * s + x * k * d + y * v * c]; };
/* a scene fades as one picture: fading each piece would show every place two strokes overlap */
const fadeTo = (c, a) => { c.canvas.style.opacity = a; };
const ink2 = (c, p, t, w = 2.6, shut = false, col = chalk()) => pen(c, p, wobbly(61, reduce ? 0 : Math.floor(t * BOIL) % 3, 977), w, shut, col);
const grip = (c, [x, y], s, t) => { const h = s * .044; c.beginPath(); c.ellipse(x, y, h, h * .9, 0, 0, 7); c.fillStyle = '#fff'; c.fill(); ink2(c, ring(8, a => [x + Math.cos(a) * h, y + Math.sin(a) * h * .9]), t, s * .034, true, INK); };
const heartAt = (c, x, y, s, a) => { if (a <= 0) return; c.save(); c.globalAlpha = a; smooth(c, BODY.heart().map(q => [x + q[0] * s, y + q[1] * s])); c.fillStyle = '#FF7A8C'; c.fill(); c.restore(); };
/* a small bunch, held where the stems cross */
const posy = (c, x, y, tilt, t, k = 1) => { c.save(); c.translate(x, y); c.rotate(tilt); c.scale(k, k); [[-11, -34], [0, -43], [11, -33]].forEach(([a, b]) => ink2(c, [[-a * .5, 13], [0, 0], [a * .5, -18], [a, b]], t, 2.1)); [[-11, -36, '#FF9EC1'], [11, -35, '#B7A2F5'], [0, -46, '#FFC94D']].forEach(([a, b, col]) => { const p = BODY.flower().map(q => [a + q[0] * 23, b + q[1] * 23]); smooth(c, p); c.fillStyle = col; c.fill(); ink2(c, p.filter((_, i) => i % 3 === 0), t, 1.8, true, INK); }); c.restore(); };
/* one line of a whim, set from the page's own letters */
const oneLine = w => { const o = { g: [], w: 0 }; w.forEach((l, i) => { if (i) o.w += 235; l.g.forEach(([k, x]) => o.g.push([k, x + o.w])); o.w += l.w; }); return o; };
const DAYS = [...new Set([/older relative/, /^Compliment/, /with flowers/].map(q => TYPE.words.findIndex(w => q.test(w))).concat(...TYPE.words.keys()))].filter(n => n > -1).map(n => oneLine(TYPE.whims[n])).filter(l => l.w < 16600), WIDEST = Math.max(...DAYS.map(l => l.w));
/* one bubble that all three of them are saying */
const together = (c, line, y, t, tips) => { const px = 16.5, w = WIDEST * px / 1000 + 40, h = 42, L = SW / 2 - w / 2, R = SW / 2 + w / 2, p = [[L + 14, y], [SW / 2 - 40, y - 1], [SW / 2 + 40, y + 1], [R - 14, y], [R - 2, y + 4], [R, y + 14], [R, y + h - 14], [R - 2, y + h - 4], [R - 14, y + h]]; [...tips].reverse().forEach(x => { const m = clamp(x, L + 28, R - 28); p.push([m + 8, y + h], [m + 5, y + h + 1], [m + (x - m) * .4, y + h + 13], [m - 4, y + h + 11], [m - 6, y + h]); }); p.push([L + 14, y + h], [L + 2, y + h - 4], [L, y + h - 14], [L, y + 14], [L + 2, y + 4]); smooth(c, p); c.fillStyle = '#fff'; c.fill(); ink2(c, p, t, 2.1, true, INK); c.save(); c.translate(SW / 2, 0); words(c, [line], 0, y + 27, px, px); c.restore(); };
/* handwriting, a stroke at a time: each letter is how wide it is, then its strokes */
const BOWL = [[.36, -.4], [.2, -.52], [.03, -.36], [.04, -.12], [.2, .01], [.37, -.12], [.38, -.36], [.27, -.5]], ABC = {
  P: [.62, [[.06, 0], [.05, -.5], [.08, -1]], [[.06, -.96], [.34, -1.04], [.52, -.82], [.38, -.56], [.08, -.48]]], H: [.7, [[.06, -1], [.04, -.5], [.05, 0]], [[.5, -1], [.49, -.5], [.52, 0]], [[.06, -.52], [.28, -.5], [.5, -.53]]], C: [.66, [[.5, -.86], [.3, -1.02], [.08, -.8], [.03, -.45], [.12, -.08], [.34, .02], [.54, -.16]]],
  B: [.6, [[.06, 0], [.05, -.5], [.08, -1]], [[.06, -.98], [.34, -1], [.42, -.78], [.3, -.56], [.08, -.53]], [[.08, -.53], [.38, -.5], [.48, -.26], [.34, -.02], [.06, 0]]], R: [.62, [[.06, 0], [.05, -.5], [.08, -1]], [[.06, -.97], [.36, -1.02], [.46, -.78], [.32, -.55], [.08, -.5]], [[.24, -.5], [.36, -.24], [.5, .02]]], A: [.64, [[.02, .01], [.14, -.5], [.27, -1]], [[.27, -1], [.4, -.5], [.52, .01]], [[.1, -.36], [.27, -.38], [.43, -.35]]], V: [.6, [[.02, -1], [.13, -.5], [.26, .01]], [[.26, .01], [.4, -.5], [.52, -1]]], E: [.54, [[.42, -.99], [.24, -.98], [.06, -.97]], [[.06, -.97], [.05, -.5], [.07, 0]], [[.06, -.5], [.2, -.51], [.36, -.5]], [[.07, 0], [.24, -.01], [.44, -.02]]],
  S: [.56, [[.44, -.88], [.26, -1.02], [.08, -.84], [.14, -.6], [.36, -.44], [.46, -.22], [.28, .01], [.04, -.12]]], I: [.24, [[.08, -1], [.07, -.5], [.09, 0]]], L: [.52, [[.07, -1], [.05, -.5], [.07, -.02]], [[.07, -.02], [.24, 0], [.42, -.03]]], Y: [.58, [[.02, -1], [.13, -.74], [.26, -.52]], [[.5, -1], [.36, -.72], [.26, -.52]], [[.26, -.52], [.25, -.25], [.27, 0]]],
  s: [.42, [[.32, -.44], [.16, -.52], [.05, -.4], [.16, -.27], [.3, -.16], [.2, .01], [.02, -.08]]], h: [.54, [[.05, -1.03], [.03, -.5], [.05, 0]], [[.05, -.3], [.18, -.5], [.35, -.36], [.36, 0]]], c: [.46, [[.34, -.42], [.18, -.52], [.03, -.34], [.05, -.1], [.2, .01], [.36, -.1]]], k: [.48, [[.05, -1.03], [.03, -.5], [.05, 0]], [[.34, -.5], [.18, -.36], [.05, -.25]], [[.13, -.3], [.24, -.14], [.36, .01]]], v: [.48, [[0, -.5], [.09, -.24], [.19, .01]], [[.19, .01], [.29, -.24], [.38, -.5]]], e: [.5, [[.04, -.27], [.2, -.29], [.36, -.32], [.28, -.5], [.1, -.47], [.02, -.24], [.12, 0], [.36, -.08]]],
  r: [.33, [[0, -.5], [.03, -.25], [.02, 0]], [[.03, -.3], [.13, -.47], [.29, -.5]]], o: [.53, BOWL], u: [.57, [[0, -.5], [.02, -.14], [.16, .01], [.33, -.12], [.37, -.5]], [[.37, -.5], [.37, -.2], [.42, 0]]], d: [.64, BOWL, [[.41, -1.02], [.4, -.5], [.44, 0]]], a: [.56, BOWL, [[.4, -.5], [.39, -.2], [.44, 0]]],
  p: [.5, [[.03, -.5], [.04, 0], [.02, .4]], [[.04, -.36], [.19, -.52], [.36, -.36], [.34, -.1], [.18, .01], [.04, -.12]]], y: [.52, [[0, -.5], [.08, -.2], [.21, -.04]], [[.42, -.5], [.25, -.02], [.06, .38]]], l: [.24, [[.06, -1.03], [.04, -.5], [.08, 0]]], m: [.68, [[0, -.5], [.03, -.25], [.02, 0]], [[.02, -.3], [.13, -.5], [.25, -.34], [.25, 0]], [[.25, -.3], [.38, -.5], [.51, -.34], [.54, 0]]], '!': [.2, [[.03, -1.04], [.02, -.7], [0, -.32]], [[-.02, -.04], [.02, .01]]] };
/* everyone writes differently: how large, how it climbs, how far it leans, how heavy, how loose, and how much each letter wanders */
const HANDS = { neat: { k: 44, climb: .06, lean: 0, w: 4.2, gap: 0, wander: 0 }, loud: { k: 38, climb: .02, lean: .06, w: 5.6, gap: .07, wander: .07 }, airy: { k: 42, climb: 0, lean: -.05, w: 2.9, gap: .13, wander: .02 }, tiny: { k: 36, climb: -.05, lean: -.08, w: 3.2, gap: .03, wander: .04 }, quick: { k: 47, climb: .1, lean: .26, w: 3.7, gap: -.03, wander: .05 }, bouncy: { k: 45, climb: .03, lean: .04, w: 4.8, gap: .03, wander: .13 } };
const dense = p => p.flatMap((a, i) => { const b = p[i + 1]; return b ? [0, .25, .5, .75].map(u => [mix(a[0], b[0], u), mix(a[1], b[1], u)]) : [a]; });
const script = (word, hand) => { const h = HANDS[hand], q = rng(word.length * 131 + word.charCodeAt(0)); let x = 0; const lines = [...word].flatMap(l => { const [w, ...strokes] = ABC[l], at = x, dy = (q() - .5) * 2 * h.wander, z = 1 + (q() - .5) * h.wander; x += w * z + h.gap; return strokes.map(p => dense(p.map(([a, b]) => { const y = b * z + dy; return [at + a * z - y * h.lean, y]; }))); }); return { lines, wide: x - h.gap, hand: h }; };
/* `k` is the size, or the hand's own */
const write = (c, { lines, hand: h }, x, y, u, t, k = h.k) => { let left = u * lines.reduce((n, p) => n + p.length, 0), tip = null; for (const p of lines) { if (left < 2) break; const l = p.slice(0, Math.ceil(left)).map(([a, b]) => [x + a * k, y + b * k - a * k * h.climb]); ink2(c, l.filter((_, i) => i % 4 === 0 || i === l.length - 1), t, h.w * k / h.k, false, k === h.k ? chalk() : INK); tip = l[l.length - 1]; left -= p.length; } return tip; };
const snaps = [1, 2, 3, 4, 5, 6].map(n => { const m = new Image(); m.src = `/img/tour/snap-${n}.jpg`; return m; });
/* what each one draws, and the feeling it turns out to be */
const DRAWN = [['flower', 'pink', 'grin', 'Proud!', 'neat'], ['drop', 'heart', 'brave', 'BRAVE', 'loud'], ['cloud', 'sky', 'calm', 'Calm', 'airy'], ['star', 'star', 'joy', 'Happy!', 'bouncy'], ['moon', 'moon', 'shy', 'shy', 'tiny'], ['ghost', 'gift', 'laugh', 'SILLY', 'loud'], ['flower', 'leaf', 'wink', 'lucky', 'quick'], ['heart', 'heart', 'swoon', 'Loved', 'neat']].map(([body, pal, look, word, hand]) => ({ body, pal, look, word: script(word, hand) }));
const drawing = n => { const f = DRAWN[n % DRAWN.length]; return new Character({ points: BODY[f.body](), pal: f.pal, look: f.look, s: 120, born: 0, stance: { rest: POSE.flower.rest, joy: [[[1, -.75, .27, .1], [-1, -2.4, .27, -.1]], [[1, -1.2, .27, .05], [-1, 2.5, .2, .05]], [[1, 1.2, .2, -.05], [-1, 1.9, .2, .05]]][n % 3], legs: 1, face: f.look } }); };
/* who's there on each turn */
const TRIOS = [[['heart', 'heart', 'glad', 80], ['star', 'star', 'wink', 88], ['gift', 'gift', 'shy', 78]], [['sun', 'sun', 'glad', 80], ['flower', 'pink', 'brave', 86], ['bubble', 'bubble', 'eager', 82]], [['ghost', 'mint', 'calm', 82, POSE.star], ['heart', 'heart', 'wink', 84], ['cloud', 'sky', 'glad', 86, POSE.bubble]]];
const SHOWS = [[['ghost', 'mint', 'joy', 84], ['sun', 'sun', 'glad', 80], ['bubble', 'bubble', 'shy', 82]], [['flower', 'pink', 'grin', 84], ['gift', 'gift', 'glad', 78], ['star', 'star', 'wink', 86]], [['bubble', 'bubble', 'joy', 86], ['heart', 'heart', 'shy', 82], ['cloud', 'leaf', 'glad', 84, POSE.bubble]]];
/* both arms up, holding something overhead */
const HOLD = { rest: [[1, 1.2, .16, -.03], [-1, 1.94, .16, .03]], joy: [[1, -1.3, .5, .03], [-1, -1.84, .5, -.03]] };
const SAID = [['Proud!', 'neat'], ['Happy!', 'bouncy'], ['SILLY', 'loud'], ['Calm', 'airy'], ['lucky', 'quick'], ['Loved', 'neat']].map(a => script(...a));
/* hop together, one after another, a sway, then the two outside and the one between */
const CHEERS = [(t, i) => ({ up: bounce(t, .38) }), (t, i) => ({ up: bounce(t, .38 + i * .16, 15) + bounce(t, 1.5 + i * .16, 9) }), (t, i, on) => ({ tilt: on ? Math.sin((t - .4) * 5) * .13 * clamp((3.3 - t) * 3) : 0 }), (t, i) => ({ up: bounce(t, i % 2 ? .72 : .38, 14) + bounce(t, i % 2 ? 1.4 : 1.06, 14) })];
/* every scene loops, and each time round is another turn. `next` is where a tap picks the following turn up from; without one, a tap just makes them cheer (`p` is seconds since) */
const SCENES = [
  /* the same whim comes out of all three of them. Each turn is another day: other people, another whim, another way of cheering */
  { len: 3.6, still: 1.8, next: .3, fades: true, make: () => [], play: (c, sets, t, n) => {
    const q = sets[n % TRIOS.length] ||= TRIOS[n % TRIOS.length].map(a => actor(...a)), alpha = Math.min(ease(t, 0, .28), 1 - ease(t, 3.38, 3.58)), k = pop(t, .35, .5) * (1 - ease(t, 3.25, 3.5)), X = [60, 170, 280], on = t > .4 && t < 3.3;
    fadeTo(c, alpha); q.forEach((o, i) => pose2(c, o, X[i], t, { joy: on, ...CHEERS[n % CHEERS.length](t, i, on) }));
    if (k > .02) { const [dy, tilt] = [[0, 0], [-34 * (1 - k), 0], [0, .16 * (1 - k)], [18 * (1 - k), 0], [0, -.16 * (1 - k)]][n % 5]; c.save(); c.globalAlpha = clamp(k * 1.6); c.translate(170, 62 + dy); c.rotate(tilt); c.scale(.8 + .2 * k, .8 + .2 * k); c.translate(-170, -62); together(c, DAYS[n % DAYS.length], 10, t, X); c.restore(); } } },
  /* one walks over with flowers and hands them across */
  { len: 6.6, still: 3.9, make: () => [actor('heart', 'heart', 'glad', 96, { ...POSE.heart, rest: [[1, -.35, .24, -.05], [-1, .8, .19, .05]], joy: [[1, -.95, .24, -.06], [-1, -2.3, .24, .06]] }), actor('star', 'star', 'glad', 102, { ...POSE.star, rest: [[-1, 3.45, .24, -.04], [1, 1.2, .2, -.08]], joy: [[-1, 3.45, .24, -.04], [1, -1, .26, .05]] })],
    play: (c, [h, s], t, n, p) => { const go = ease(t, .7, 2.2), back = ease(t, 5, 6.3), walk = t > .7 && t < 2.2 || t > 5 && t < 6.3, give = ease(t, 2.4, 2.75), given = t > 2.6; pose2(c, s, 238, t, { joy: t > 2.75 && t < 6.35 || p < 1.2, up: bounce(t, 2.9, 11) + bounce(p, .1, 14) }); const to = handOf(s, 0); pose2(c, h, 50, t); const reach = handOf(h, 0)[0] - 50, near = to[0] - reach - 3, x = mix(50, near, go - back); /* redrawn in place: the first pass only measured the arm */ c.clearRect(-PADX, -PADY, PADX + 120, SH + PADY * 2); pose2(c, h, x, t, { walk: walk ? 1 : 0, joy: given && t < 6.35 || p < 1.2 && !walk, up: walk ? 0 : bounce(p, 0, 14) }); const from = t < 2.6 ? handOf(h, 0) : to, at = [mix(from[0], to[0], give), mix(from[1], to[1], give)], k = t < 6.3 ? pop(t, .1, .4) : 1 - ease(t, 6.3, 6.55); if (k > .02) { posy(c, at[0], at[1], mix(.1, -.2, give) + Math.sin(t * 9) * .05 * (walk && !given ? 1 : 0), t, k); if (t < 2.7) grip(c, handOf(h, 0), h.s, t); if (t > 2.4) grip(c, to, s.s, t); } [[0, t - 3], [16, t - 3.4], [-26, p - .1], [22, p - .25], [4, p - .5]].forEach(([dx, a]) => { const r = clamp(a / 1.5); heartAt(c, 160 + dx + Math.sin(r * 5) * 5, 74 - r * 44, 19, r > 0 && r < 1 ? clamp((1 - r) * 3) * clamp(r * 8) : 0); }); } },
  /* a drawing appears, comes to life and gets its name */
  { len: 7.4, still: 5.4, next: 0, fades: true, make: () => [], play: (c, q, t, n) => { const f = DRAWN[n % DRAWN.length]; if (q.turn !== n) { q.turn = n; q[0] = drawing(n); } const [d] = q, X = 92, Y = FLOOR - d.foot * d.s, p = d.pts.map(v => [X + v[0] * d.s, Y + v[1] * d.s]), k = ease(t, .2, 1.8), out = ease(t, 6.8, 7.2); c.save(); fadeTo(c, 1 - out); if (k > 0 && t < 2) { const l = [...p, p[0], p[1]].slice(0, Math.floor(k * p.length) + 2), e = l[l.length - 1]; ink2(c, l.filter((_, i) => i % 2 === 0 || i === l.length - 1), t, 4.4); if (t < 1.9) pencil(c, e[0], e[1], t, 0, true); } if (t >= 2) { d.born = clamp((t - 2) / 1.1); d.x = X; d.y = Y - bounce(t, 3.05, 12); d.joy = 1; d.sq = .015 * Math.sin(t * 2.2); d.draw(c, t); } const u = clamp((t - 3.3) / 1.3); if (u > 0) { const e = write(c, f.word, 190, 118, u, t); if (e && u < 1) pencil(c, e[0], e[1], t, 0, true); } c.restore(); } },
  /* one holds up a photo with how it felt written under it, and the others love it. Each turn is someone else's day */
  { len: 5.4, still: 2.8, next: .65, fades: true, make: () => [], play: (c, sets, t, n) => { const m = n % SHOWS.length, [g, a, b] = sets[m] ||= SHOWS[m].map((q, i) => actor(...q, ...(i ? [] : [{ ...HOLD, face: q[2] }]))), snap = snaps[n % snaps.length], word = SAID[n % SAID.length];
    const alpha = Math.min(ease(t, 0, .28), 1 - ease(t, 5.15, 5.38)), k = pop(t, .7, .45) * (1 - ease(t, 4.7, 5)), seen = t > 1.1 && t < 4.6, late = m % 2 ? .22 : 0; fadeTo(c, alpha); pose2(c, a, 54, t, { joy: seen, up: bounce(t, 1.15 + late) + (m === 2 ? bounce(t, 1.6, 6) : 0) }); pose2(c, b, 284, t, { joy: seen, up: bounce(t, 1.37 - late) + (m === 1 ? bounce(t, 1.75, 6) : 0), tilt: m === 2 && seen ? Math.sin(t * 6) * .06 : 0 }); pose2(c, g, 168, t, { joy: t > .7 && t < 4.9 });
    if (k > .02) { const l = handOf(g, 1), r = handOf(g, 0), w = r[0] - l[0] + 4, h = 92, y = (l[1] + r[1]) / 2, W2 = w - 10, H2 = h - 28; c.save(); c.translate(168, y); c.scale(k, k); c.translate(0, -h / 2 + 12 - 26 * ease(t, 4.7, 5)); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 4); c.fill(); c.fillStyle = '#d9dde3'; c.fillRect(-w / 2 + 5, -h / 2 + 5, W2, H2); if (snap.complete && snap.naturalWidth) { const z = Math.max(W2 / snap.width, H2 / snap.height), sw = W2 / z, sh = H2 / z; c.drawImage(snap, (snap.width - sw) / 2, (snap.height - sh) / 2, sw, sh, -w / 2 + 5, -h / 2 + 5, W2, H2); }
      { const z = 15; write(c, word, -word.wide * z / 2, h / 2 - 7, 1, t, z); }
      ink2(c, [[-w / 2, -h / 2], [0, -h / 2 + 1], [w / 2, -h / 2], [w / 2 - 1, 0], [w / 2, h / 2], [0, h / 2 - 1], [-w / 2, h / 2], [-w / 2 + 1, 0]].flatMap(v => [v, v]), t, 2.1, true, INK); c.restore(); if (k > .9) { grip(c, l, g.s, t); grip(c, r, g.s, t); } }
    [[102, 1.3], [232, 1.55], [116, 2.3], [222, 2.7]].forEach(([x, at]) => { const r = clamp((t - at) / 1.4); heartAt(c, x + Math.sin(r * 5) * 5, 84 - r * 54, 17, r > 0 && r < 1 ? clamp((1 - r) * 3) * clamp(r * 8) : 0); }); } }];
const stages = [...document.querySelectorAll('.act')].map(el => ({ el, i: el.dataset.i - 1, on: false, t0: 0, turn: 0, poked: -1e9, cast: null }));
function act(s, t) { const { el } = s, w = el.clientWidth; if (!w) return; const FW = SW + PADX * 2, FH = SH + PADY * 2, k = Math.min(3, Math.max(2, devicePixelRatio || 1)) * Math.min(1.4, w / FW), c = el.getContext('2d'); if (el.width !== Math.round(FW * k)) { el.width = Math.round(FW * k); el.height = Math.round(FH * k); } c.setTransform(k, 0, 0, k, PADX * k, PADY * k); c.clearRect(-PADX, -PADY, FW, FH); s.cast ||= SCENES[s.i].make(); inColor(INK, 0, () => SCENES[s.i].play(c, s.cast, t, s.turn, (performance.now() - s.poked) / 1000)); }
const perform = ms => { requestAnimationFrame(perform); if (paused || document.hidden) return; for (const s of stages) if (s.on) { const q = SCENES[s.i]; let t = (ms - s.t0) / 1000; if (t >= q.len) { s.t0 = ms; s.turn++; t = 0; } act(s, reduce ? q.still : Math.max(0, t)); } }; requestAnimationFrame(perform);
const cue2 = (el, on, wait = 0) => { const s = stages.find(q => q.el === el); if (!on) { s.on = false; return; } if (s.on) return; s.t0 = performance.now() + 1; s.on = true; };
stages.forEach(s => s.el.parentElement.addEventListener('click', () => { const q = SCENES[s.i]; if (q.next === undefined) { s.poked = performance.now(); return; } s.turn++; s.t0 = performance.now() - q.next * 1000; if (q.fades && !reduce) s.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' }); }));

/* ---------- moving between sections ---------- */
const sts = [...how.querySelectorAll('.st')], clips = [...phone.querySelectorAll('.clip')], reached = () => { const n = !!at_; cta.inert = !n || small; document.body.classList.toggle('away', n && !small); };
function show(n) { if (n === at_) return; const was = at_; at_ = n; if (n) count('page' + (n + 1)); document.body.dataset.step = n; cueHint(0); copy.inert = !!n; hint.setAttribute('aria-label', n === 4 ? 'Back to top' : n ? 'Next step' : 'See how it works'); bits.forEach((p, i) => { const on = i === n - 1; p.classList.toggle('on', on); p.classList.toggle('past', i < n - 1); p.inert = !on; const el = p.querySelector('.act'); if (on) cue2(el, true); else setTimeout(() => at_ === i + 1 || cue2(el, false), 450); }); dots.forEach((b, i) => b.setAttribute('aria-current', i === n ? 'step' : 'false')); { const d = document.getElementById('dots'); d.classList.toggle('up', n < was); d.style.setProperty('--at', n); }
  clips.forEach((c, i) => { const on = i === n - 1; c.classList.toggle('on', on); if (on) playIn(c, true); else setTimeout(() => at_ === i + 1 || stopIn(c), 450); if (i === n) ready2(seen2(c)); });
  if (n) film.pause(); else if (!reduce && !paused) playFilm().catch(() => {}); phone.setAttribute('aria-label', n === 4 ? 'Back to top' : 'Next step'); if (talk && !talk.c.mine) talk = null; demo = null; document.getElementById('said').textContent = n ? bits[n - 1].querySelector('h2').getAttribute('aria-label') : ''; reached(); aim(); }
const jump = n => show(clamp(n, 0, 4));
/* going on from the last page starts over at the first */
const turn = d => jump(d > 0 && at_ === 4 ? 0 : at_ + d);
onward = () => { if (small) how.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); else turn(1); };
if (!OUT) [cta, document.getElementById('end')].forEach(b => b.addEventListener('click', () => { goHome(); setTimeout(toJoin, small ? 0 : 60); }));
document.querySelectorAll('.fact').forEach(b => b.addEventListener('click', () => readStudy(b.dataset.study)));
hint.addEventListener('click', e => { if (e.detail && tookTap) return; onward(); }); dots.forEach((b, i) => b.addEventListener('click', () => jump(i)));
away = () => !small && !!at_; goHome = () => { if (at_) jump(0); };
{
  const free = e => !small && loaded && !paused && !(e.target.closest && e.target.closest('dialog'));
  /* a move that comes too soon waits its turn, and only the latest one is kept */
  const REST = 420, flick = flicks(); let went = -9999, next = 0, wheeled = -9999;
  const go = d => { clearTimeout(next); const left = REST - (performance.now() - went); if (left > 0) { next = setTimeout(() => go(d), left); return; } went = performance.now(); turn(d); };
  addEventListener('wheel', e => { if (e.ctrlKey || !free(e)) return; e.preventDefault(); const by = e.deltaY * (e.deltaMode ? 24 : 1), gap = e.timeStamp - wheeled; if (!by) return; wheeled = e.timeStamp;
    /* a mouse wheel's click is a whole step, however few pixels it reports */
    const click = gap > 90 && (e.deltaMode || e.wheelDeltaY && e.wheelDeltaY % 120 === 0 && Math.abs(e.wheelDeltaY) !== Math.abs(by) * 3), moved = flick(by, e.timeStamp), d = click ? Math.sign(by) : moved; if (d) go(d); }, { passive: false });
  let from2 = null; addEventListener('touchstart', e => { from2 = free(e) && !held ? e.touches[0].clientY : null; }, { passive: true }); addEventListener('touchend', e => { if (from2 === null) return; const by = from2 - e.changedTouches[0].clientY; from2 = null; if (Math.abs(by) > 44) turn(Math.sign(by)); }, { passive: true });
  addEventListener('keydown', e => { if (!free(e) || e.metaKey || e.ctrlKey || e.altKey || e.target.closest('input') || e.key === ' ' && e.target.matches(':focus-visible') && e.target.closest('button,a,[role=button]')) return; const by = { PageDown: 1, ArrowDown: 1, PageUp: -1, ArrowUp: -1, ' ': e.shiftKey ? -1 : 1 }[e.key], to = { Home: 0, End: 4 }[e.key]; if (by === undefined && to === undefined) return; e.preventDefault(); if (e.repeat) return; if (by) turn(by); else jump(to); });
}
/* on a phone, pulling up once more when the page has already ended goes back to the top. It waits for the page to stop bouncing, or the browser drops the scroll */
{ const top = () => scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }), ended = () => scrollY + innerHeight >= root.scrollHeight - 3; let from = null;
  addEventListener('touchstart', e => { from = small && loaded && !paused && !held && e.touches.length === 1 && !e.target.closest('dialog') && ended() ? e.touches[0].clientY : null; }, { passive: true });
  addEventListener('touchend', e => { if (from !== null && !held && !stroke && from - e.changedTouches[0].clientY > 60) setTimeout(() => ended() && top(), 380); from = null; }, { passive: true }); }
{ let was = small; addEventListener('resize', () => { if (small !== was) { if (small) show(0); else sts.forEach(s => { cue2(s.querySelector('.act'), false); }); was = small; } how.inert = !small; reached(); stages.forEach(s => { if (s.on && reduce) act(s, SCENES[s.i].still); }); }); }
document.getElementById('sheet').addEventListener('close', () => setTimeout(() => { const f = document.activeElement; if (!small && !sheet.open && (f === document.body || f.closest('#links'))) more.focus({ preventScroll: true }); if (away()) film.pause(); playing.forEach(el => playIn(el)); }, 60));
how.inert = !small;
/* on a phone the steps are a page to scroll, and each scene plays while you can see it */
{ const see = new IntersectionObserver(es => es.forEach(e => { if (!small) return; if (e.isIntersecting) count('page' + (sts.indexOf(e.target) + 2)); cue2(e.target.querySelector('.act'), e.isIntersecting); }), { threshold: .25 }); sts.forEach(s => see.observe(s)); }
document.addEventListener('focusin', e => { if (e.target.type === 'email') count('tappedJoin'); });
count('visit');
size(); 
})();
