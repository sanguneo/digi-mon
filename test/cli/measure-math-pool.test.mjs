import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

test('math pool measurement respects --max below its first batch size', () => {
  const max = 128;
  const dir = mkdtempSync(path.join(os.tmpdir(), 'digi-mon-math-pool-'));
  try {
    const output = path.join(dir, 'pool.json');
    const result = spawnSync(process.execPath, [path.join(ROOT, 'tools', 'measure-math-pool.mjs'), '--max', String(max), '--json', output], {
      cwd: ROOT,
      encoding: 'utf8',
    });
    assert.ifError(result.error);
    assert.equal(result.status, 0, result.stderr);
    const report = JSON.parse(readFileSync(output, 'utf8'));
    assert.equal(report.maxSamples, max);
    assert.ok(report.rows.length > 0);
    const counts = report.rows.flatMap((row) => Object.entries(row.byDifficulty).map(([difficulty, unique]) => ({ generator: row.generatorId, difficulty, unique })));
    assert.ok(counts.some(({ unique }) => unique === max), 'expected a generator to reach the sample cap');
    for (const { generator, difficulty, unique } of counts) {
      assert.ok(unique <= max, `${generator} difficulty ${difficulty} drew at least ${unique} unique samples (limit ${max})`);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
