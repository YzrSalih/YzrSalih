// Builds the pixel README: every section is one animated SVG in assets/, drawn from live GitHub data.
// GitHub strips JavaScript from READMEs but plays CSS animations inside SVG images, so all motion is CSS.
//   GITHUB_TOKEN=... node scripts/generate.mjs      (no dependencies, Node 20+)
import { mkdirSync, writeFileSync } from 'node:fs';

const LOGIN = 'YzrSalih';
const ACCENT = '#ff3347';

/* ---------- content that isn't on GitHub: edit here ---------- */
const NAME = ['SALIH', 'YAZAR'];
const TITLE = 'AI Software Developer · Systems Architect · Full-Stack Engineer';
const SUB = 'founder of MigraAgent · building CoWrite and Codezy';
const HISTORY = [
  ['2026    → now', 'Founder & Lead Architect, MigraAgent', true],
  ['2026-06 → 2026-12', 'AI Software Developer @ Otovo'],
  ['2025-12 → 2026-02', 'Full-Stack Developer @ MyTrux, Inc.'],
  ['2024-03 → 2025-09', 'Software Developer @ Enresoft LLC'],
  ['2022-03 → 2024-03', 'Software Developer @ Soft Innovas'],
  ['2021-03 → 2024-09', 'init: B.Sc. Computer Science, Warsaw'],
];
const STACK = [
  ['Py', 'Python', '#306998', '#ffd43b'], ['TS', 'TypeScript', '#3178c6', '#fff'], ['JS', 'JavaScript', '#f7df1e', '#111'],
  ['Go', 'Go', '#00add8', '#fff'], ['Jv', 'Java', '#e76f00', '#fff'], ['Rs', 'Rust', '#2b1b14', '#f0a27a'],
  ['Re', 'React', '#20232a', '#61dafb'], ['N', 'Next.js', '#f2f2f2', '#000'], ['Sv', 'Svelte', '#ff3e00', '#fff'],
  ['Sp', 'Spring Boot', '#6db33f', '#fff'], ['Pg', 'PostgreSQL', '#4169e1', '#fff'], ['Rd', 'Redis', '#dc382d', '#fff'],
  ['Fb', 'Firebase', '#ffca28', '#5a3a00'], ['Dk', 'Docker', '#2496ed', '#fff'], ['K8', 'Kubernetes', '#326ce5', '#fff'],
  ['Aw', 'AWS', '#232f3e', '#ff9900'], ['Gc', 'GCP', '#4285f4', '#fff'], ['Sf', 'Salesforce', '#00a1e0', '#fff'],
];
const PROJECTS = ['migraagent-ai', 'cusum-anomaly-detection', 'url-shield-ai', 'end-to-end-devops-arena'];
const LINKS = [['MigraAgent', 'migraagent.com'], ['CoWrite', 'cowrite.eu'], ['Codezy', 'codezyfor.me'], ['Email'], ['LinkedIn'], ['Medium']];

/* ---------- data ---------- */
const token = process.env.GITHUB_TOKEN;
if (!token) throw new Error('GITHUB_TOKEN is missing');
const query = `query($login: String!) { user(login: $login) { createdAt
  repositories(first: 100, ownerAffiliations: OWNER, privacy: PUBLIC) { totalCount nodes { name description isFork primaryLanguage { name } } }
  contributionsCollection { restrictedContributionsCount
    contributionCalendar { totalContributions weeks { contributionDays { date weekday contributionCount contributionLevel } } } } } }`;
const res = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'pixel-readme' },
  body: JSON.stringify({ query, variables: { login: LOGIN } }),
});
const json = await res.json();
if (!res.ok || json.errors || !json.data?.user) throw new Error(`GitHub API: ${res.status} ${JSON.stringify(json.errors ?? json.message)}`);
const user = json.data.user;
const repos = user.repositories.nodes;
const cal = user.contributionsCollection.contributionCalendar;
const days = cal.weeks.flatMap((w) => w.contributionDays);
const activeDays = days.filter((d) => d.contributionCount).length;
const bestDay = Math.max(...days.map((d) => d.contributionCount));

/* ---------- helpers ---------- */
const MONO = "ui-monospace,SFMono-Regular,'SF Mono',Menlo,Consolas,'Liberation Mono',monospace";
const BG = '#0a0a0c', TEXT = '#e6e6ea', DIM = '#8b8b96', LINE = '#22222a';
const W = 900;
const n = (v) => +v.toFixed(2);
const fmt = (v) => v.toLocaleString('en-US');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const hash = (i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const rgb = [1, 3, 5].map((i) => parseInt(ACCENT.slice(i, i + 2), 16));
// accent ramp: 0 is nearly black, .75 the accent, 1 a pale tint
const tone = (l) => {
  const x = Math.max(0, Math.min(1, l)), dark = rgb.map((v) => v * 0.1 + 10), pale = rgb.map((v) => v + (255 - v) * 0.6);
  const [p, q, f] = x < 0.75 ? [dark, rgb, x / 0.75] : [rgb, pale, (x - 0.75) / 0.25];
  return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * f).toString(16).padStart(2, '0')).join('');
};
const G = {
  A: '01110100011000111111100011000110001', H: '10001100011000111111100011000110001', I: '11111001000010000100001000010011111',
  L: '10000100001000010000100001000011111', R: '11110100011000111110101001001010001', S: '01111100001000001110000010000111110',
  Y: '10001100010101000100001000010000100', Z: '11111000010001000100010001000011111',
};

// Every element's resting state is its final state; the animations only play "from" somewhere. So viewers
// without animation support, or with reduced motion on, simply see the finished picture.
const CSS = `text{font-family:${MONO};white-space:pre}
.p{animation:p .5s cubic-bezier(.2,.9,.3,1) backwards}
.d{animation:d .55s cubic-bezier(.3,1.5,.5,1) backwards}
.f{animation:f .5s ease-out backwards}
.s{animation:s .4s cubic-bezier(.3,1.5,.5,1) backwards;transform-box:fill-box;transform-origin:center}
.c{transform:scaleX(0);transform-box:fill-box;transform-origin:100% 50%;animation:c .6s backwards}
.w{animation:w 4s ease-in-out infinite}
.k{animation:k 1.2s steps(1) infinite}
@keyframes p{from{opacity:0;transform:translateY(-36px)}}
@keyframes d{from{opacity:0;transform:translateY(-24px)}}
@keyframes f{from{opacity:0}}
@keyframes s{from{opacity:0;transform:scale(.2)}}
@keyframes c{from{transform:scaleX(1)}}
@keyframes w{50%{opacity:.62}}
@keyframes k{50%{opacity:0}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}`;
const at = (s) => `style="animation-delay:${n(s)}s"`;
const sq = (x, y, s, fill, cls, delay) => `<rect x="${n(x)}" y="${n(y)}" width="${n(s)}" height="${n(s)}" fill="${fill}"${cls ? ` class="${cls}" ${at(delay)}` : ''}/>`;
const text = (s, x, y, size, fill, o = {}) =>
  `<text x="${n(x)}" y="${n(y)}" font-size="${size}" fill="${fill}"${o.w ? ` font-weight="${o.w}"` : ''}${o.a ? ` text-anchor="${o.a}"` : ''}${o.len ? ` textLength="${n(o.len)}" lengthAdjust="spacingAndGlyphs"` : ''}${o.t != null ? ` class="f" ${at(o.t)}` : ''}>${esc(s)}</text>`;
// text that types itself: a background-coloured cover steps away, one character at a time
const typed = (s, x, y, size, fill, t, o = {}) => {
  const len = [...s].length * size * 0.6;
  return text(s, x, y, size, fill, { ...o, len, t: null })
    + `<rect x="${n(x - 1)}" y="${n(y - size)}" width="${n(len + 4)}" height="${n(size * 1.4)}" fill="${BG}" class="c" style="animation-delay:${n(t)}s;animation-timing-function:steps(${[...s].length})"/>`;
};
const label = (name, cmd) => sq(40, 35, 12, ACCENT, 'f', 0) + text(name, 62, 47, 19, TEXT, { w: 600, t: 0 }) + typed(cmd, 78 + name.length * 11.4, 47, 15, DIM, 0.15);
const card = (h, alt, body, w = W) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(alt)}"><title>${esc(alt)}</title><style>${CSS}</style><rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="10" fill="${BG}" stroke="${LINE}"/>${body}</svg>\n`;
const out = {};

/* ---------- header: a lit pixel sphere and the name ---------- */
{
  let b = '';
  const N = 22, r = N / 2 - 0.4, L = [-0.45, -0.6, 0.66], ln = Math.hypot(...L);
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const dx = (i + 0.5 - N / 2) / r, dy = (j + 0.5 - N / 2) / r, d2 = dx * dx + dy * dy;
    if (d2 > 1) continue;
    const lam = Math.max(0, (dx * L[0] + dy * L[1] + Math.sqrt(1 - d2) * L[2]) / ln);
    let l = 0.08 + 0.56 * lam + 0.14 * lam ** 14;
    l = Math.max(0.1, Math.floor(l * 5 + bayer[(j % 4) * 4 + (i % 4)] / 16) / 5);
    const ci = Math.floor((i - 6) / 2), cj = Math.floor((j - 4) / 2);
    if (ci >= 0 && ci < 5 && cj >= 0 && cj < 7 && G[NAME[0][0]][cj * 5 + ci] === '1') l = 0.97;
    const k = j * N + i;
    b += sq(41 + i * 12, 41 + j * 12, 10, tone(l), 'p', 0.05 + (j / N) * 0.8 + hash(k) * 0.45);
  }
  NAME.forEach((word, wi) => [...word].forEach((ch, ci) => {
    for (let r2 = 0; r2 < 7; r2++) for (let c = 0; c < 5; c++) {
      if (G[ch][r2 * 5 + c] !== '1') continue;
      const col = ci * 6 + c, k = 9000 + wi * 999 + col * 7 + r2;
      const px = sq(341 + col * 18, 41 + wi * 140 + r2 * 18, 16, tone(0.86 - r2 * 0.045 + (hash(k) - 0.5) * 0.12), 'd', 0.55 + wi * 0.35 + col * 0.028 + r2 * 0.02);
      b += hash(k * 7) > 0.8 ? `<g class="w" ${at(3 + hash(k) * 4)}>${px}</g>` : px;
    }
  }));
  b += typed(TITLE, 40, 352, 20, TEXT, 1.7, { w: 500 }) + text(SUB, 40, 384, 17, DIM, { t: 2.5 });
  out.header = card(414, `${NAME.join(' ')}. ${TITLE}. ${SUB}`, b);
}

/* ---------- about: a career as a git log ---------- */
{
  const y0 = 92, step = 36;
  let b = label('career', 'git log --graph --oneline') + `<rect x="50" y="${y0 - 5}" width="2" height="${step * (HISTORY.length - 1)}" fill="${tone(0.45)}" class="f" ${at(0.4)}/>`;
  HISTORY.forEach(([date, msg, head], i) => {
    const y = y0 + i * step, t = 0.4 + i * 0.3;
    b += sq(45, y - 11, 12, tone(head ? 0.95 : 0.7), 's', t) + text(date, 76, y, 16, tone(0.75), { t, len: [...date].length * 9.6 });
    b += head ? text('(HEAD → main)', 262, y, 16, ACCENT, { w: 600, t }) + typed(msg, 400, y, 16, TEXT, t + 0.1) : typed(msg, 262, y, 16, TEXT, t + 0.05);
  });
  out.about = card(y0 + step * HISTORY.length, `Career: ${HISTORY.map((h) => `${h[0].replace(/ +/g, ' ')} ${h[1]}`).join('; ')}`, b);
}

/* ---------- stack ---------- */
{
  let b = label('stack', `ls ~/stack | wc -l  ${STACK.length}`);
  STACK.forEach(([mono, name, bg, fg], i) => {
    const x = 40 + (i % 6) * 139, y = 72 + Math.floor(i / 6) * 114, t = 0.3 + i * 0.06;
    b += `<g class="s" ${at(t)}><rect x="${x}" y="${y}" width="125" height="102" fill="#141418"/><rect x="${x + 40}" y="${y + 14}" width="45" height="45" fill="${bg}"/>`
      + text(mono, x + 62.5, y + 43, 18, fg, { w: 700, a: 'middle' }) + text(name, x + 62.5, y + 85, 15, '#b4b4bc', { a: 'middle' }) + '</g>';
  });
  out.stack = card(72 + Math.ceil(STACK.length / 6) * 114 + 18, `Stack: ${STACK.map((s) => s[1]).join(', ')}`, b);
}

/* ---------- stats: bars of squares and a languages waffle ---------- */
{
  const years = Math.floor((Date.now() - new Date(user.createdAt)) / 31557600000);
  const stats = [
    // GitHub only splits public work into commits and PRs, so the bars use numbers that include private work
    ['contribs', cal.totalContributions], ['active', activeDays], ['best day', bestDay], ['repos', user.repositories.totalCount], ['years', years],
  ];
  const max = Math.max(...stats.map((s) => s[1]), 1), base = 290;
  let b = label('stats', `gh api /users/${LOGIN}`);
  stats.forEach(([name, val], i) => {
    const x = 46 + i * 88, rows = val ? Math.max(1, Math.round(11 * (val / max) ** 0.35)) : 0, t = 0.3 + i * 0.12;
    for (let r = 0; r < rows; r++) for (let c = 0; c < 4; c++) b += sq(x + c * 16, base - (r + 1) * 16, 14, tone(0.45 + (r / 11) * 0.42), 's', t + r * 0.07);
    b += text(fmt(val), x + 31, base - rows * 16 - 10, 18, TEXT, { w: 600, a: 'middle', t: t + rows * 0.07 }) + text(name, x + 31, base + 24, 15, DIM, { a: 'middle', t });
  });
  // one square per percent of public, non-fork repositories, by main language
  const count = {};
  for (const r of repos) if (!r.isFork && r.primaryLanguage) count[r.primaryLanguage.name] = (count[r.primaryLanguage.name] ?? 0) + 1;
  const sorted = Object.entries(count).sort((a, z) => z[1] - a[1]);
  const top = sorted.length > 6 ? [...sorted.slice(0, 5), ['Other', sorted.slice(5).reduce((s, l) => s + l[1], 0)]] : sorted;
  const total = top.reduce((s, l) => s + l[1], 0) || 1;
  const langs = top.map(([name, v]) => ({ name, pct: Math.floor((v / total) * 100), rest: ((v / total) * 100) % 1 }));
  [...langs].sort((a, z) => z.rest - a.rest).slice(0, 100 - langs.reduce((s, l) => s + l.pct, 0)).forEach((l) => l.pct++);
  let k = 0;
  b += text('main language, % of repos', 500, 78, 15, DIM, { t: 0.3 });
  langs.forEach((l, li) => {
    const shade = tone(0.95 - li * 0.14);
    for (let q = 0; q < l.pct; q++, k++) b += sq(500 + (k % 10) * 20, 94 + Math.floor(k / 10) * 20, 18, shade, 'd', 0.4 + k * 0.012);
    const y = 112 + li * 33, t = 0.9 + li * 0.1;
    b += sq(720, y - 11, 12, shade, 'f', t) + text(l.name, 740, y, 15, TEXT, { t }) + text(l.pct, 862, y, 15, DIM, { a: 'end', t });
  });
  out.stats = card(338, `Last year: ${stats.map((s) => `${s[1]} ${s[0]}`).join(', ')}. Main language by repository: ${langs.map((l) => `${l.name} ${l.pct}%`).join(', ')}`, b);
}

/* ---------- streak: the real contribution calendar ---------- */
{
  const gx = 84, gy = 100, cp = 14.6, LV = { NONE: 0.07, FIRST_QUARTILE: 0.5, SECOND_QUARTILE: 0.65, THIRD_QUARTILE: 0.8, FOURTH_QUARTILE: 1 };
  let b = label('activity', "git log --since='1 year ago'"), lastX = -99;
  cal.weeks.forEach((w, c) => {
    const first = w.contributionDays.find((d) => d.date.endsWith('-01'));
    const x = gx + c * cp;
    if (first && x - lastX > 40 && c < 51) { b += text(new Date(first.date).toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }), x, gy - 12, 14, DIM, { t: 0.2 }); lastX = x; }
    for (const d of w.contributionDays) b += sq(x, gy + d.weekday * cp, 12.4, tone(LV[d.contributionLevel]), 's', 0.3 + c * 0.035 + d.weekday * 0.012);
  });
  ['Mon', 'Wed', 'Fri'].forEach((d, i) => { b += text(d, 40, gy + (1 + i * 2) * cp + 11, 14, DIM, { t: 0.2 }); });
  const y = gy + 7 * cp + 36;
  // private work is only a number here, and only when "Private contributions" is switched on in the GitHub profile
  const hidden = user.contributionsCollection.restrictedContributionsCount;
  b += text(`${fmt(cal.totalContributions)} contributions in the last year${hidden ? `, ${fmt(hidden)} private` : ''}`, 40, y, 16, TEXT, { t: 2 });
  b += `<text x="860" y="${n(y)}" font-size="16" text-anchor="end" fill="${DIM}" class="f" ${at(2)}>active days <tspan fill="${ACCENT}" font-weight="600">${activeDays}</tspan>   best day <tspan fill="${TEXT}" font-weight="600">${bestDay}</tspan></text>`;
  out.activity = card(Math.round(y + 28), `${cal.totalContributions} contributions in the last year, ${activeDays} active days, best day ${bestDay}`, b);
}

/* ---------- projects: one card per repository, so each can link to it ---------- */
PROJECTS.forEach((name, i) => {
  const repo = repos.find((r) => r.name === name);
  if (!repo) throw new Error(`Project "${name}" is not a public repository of ${LOGIN}`);
  const lines = [''];
  for (const wd of (repo.description ?? '').split(' ')) {
    const next = `${lines.at(-1)} ${wd}`.trim();
    if (next.length > 42) lines.push(wd); else lines[lines.length - 1] = next;
  }
  if (lines.length > 3) { lines.length = 3; lines[2] = lines[2].slice(0, 40) + '…'; }
  const t = 0.2 + i * 0.18, lang = repo.primaryLanguage?.name ?? '';
  let b = sq(22, 25, 12, tone(0.7), 's', t) + text(name, 44, 37, 18, ACCENT, { w: 600, t });
  lines.forEach((ln, j) => { b += text(ln, 22, 68 + j * 22, 15.5, '#b4b4bc', { t: t + 0.15 + j * 0.1 }); });
  b += sq(22, 135, 11, ACCENT, 's', t + 0.4) + text(lang, 42, 146, 15, DIM, { t: t + 0.4 });
  out[`project-${i + 1}`] = card(168, `${name}: ${repo.description ?? ''} (${lang})`, b, 444);
});

/* ---------- links and the push ---------- */
LINKS.forEach(([name, site], i) => {
  const t = i * 0.1;
  out[`link-${name.toLowerCase()}`] = card(48, site ? `${name}, ${site}` : name, sq(18, 18, 12, tone(0.85), 's', t) + text(name, 40, 30, 17, TEXT, { w: 600, t })
    + (site ? text(site, 274, 30, 14, DIM, { a: 'end', t }) : ''), 290);
});
{
  const cells = 52, t = 1;
  let b = typed('$ git push origin main', 40, 44, 17, TEXT, 0.2, { w: 600 }) + text(`Writing contributions: 100% (${fmt(cal.totalContributions)}/${fmt(cal.totalContributions)}), done.`, 40, 72, 15, DIM, { t: t + 1 });
  for (let i = 0; i < cells; i++) b += sq(40 + i * 15.8, 90, 12, tone(0.1)) + sq(40 + i * 15.8, 90, 12, tone(0.75), 'f', t + i * 0.02);
  b += `<rect x="40" y="118" width="10" height="17" fill="${ACCENT}" class="k"/>`;
  out.push = card(152, '$ git push origin main, done', b);
}

mkdirSync('assets', { recursive: true });
for (const [name, svg] of Object.entries(out)) writeFileSync(`assets/${name}.svg`, svg);
console.log(Object.entries(out).map(([k, v]) => `${k} ${(v.length / 1024).toFixed(0)}KB`).join(', '));
