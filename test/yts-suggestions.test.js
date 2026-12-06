const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadYtsHelpers() {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const match = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(match, 'index.html should contain an inline script block');
  const scriptSrc = match[1];

  // Validate syntax of the entire script block
  assert.doesNotThrow(() => new vm.Script(scriptSrc), 'index.html script should parse cleanly');

  // Extract pure helper functions and constants to test directly
  const helperSrc = [
    scriptSrc.match(/const YTS_GENRE_MAP = [\s\S]*?;/)[0],
    scriptSrc.match(/function normalizeYtsGenres\([\s\S]*?\n\}/)[0],
    scriptSrc.match(/function filterYtsSuggestions\([\s\S]*?\n\}/)[0],
    '({ normalizeYtsGenres, filterYtsSuggestions })',
  ].join('\n');

  return vm.runInNewContext(helperSrc);
}

const { normalizeYtsGenres, filterYtsSuggestions } = loadYtsHelpers();

test('normalizeYtsGenres maps Sci-Fi to Science Fiction and joins with commas', () => {
  assert.strictEqual(
    normalizeYtsGenres(['Action', 'Sci-Fi', 'Thriller']),
    'Action, Science Fiction, Thriller'
  );
  assert.strictEqual(normalizeYtsGenres([]), '');
  assert.strictEqual(normalizeYtsGenres(null), '');
});

test('filterYtsSuggestions excludes movies already in the list (case-insensitive) and deduplicates', () => {
  const existing = [
    { title: 'Supergirl' },
    { title: '  Project Hail Mary ' },
  ];
  const suggestions = [
    { id: 1, title: 'supergirl', year: '2026' },
    { id: 2, title: 'New Release A', year: '2026' },
    { id: 3, title: 'Project Hail Mary', year: '2026' },
    { id: 4, title: 'new release a', year: '2026' },
    { id: 5, title: 'New Release B', year: '2026' },
    { id: 6, title: '   ', year: '2026' },
  ];

  const filtered = filterYtsSuggestions(suggestions, existing);
  assert.deepStrictEqual(
    filtered.map(m => m.id),
    [2, 5]
  );
});
