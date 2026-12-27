import assert from "node:assert/strict";
import { test } from "vitest";

import { measureSupportRows } from "./measureSupportRows";

test("a scaled support row keeps its open end and rejects an overflowing sum", (): void => {
  const matrix = { rows: 2, columns: 2, start: [0, 1, 2], index: [0, 0], value: [3, 4] };
  const above = [Infinity, 0];
  assert.equal(measureSupportRows(matrix, [1, 1], [7, 0], above), 0);
  const low = 7 + 2e-7;
  assert.equal(measureSupportRows(matrix, [1, 1], [low, 0], above), (low - 7) / 5);
  assert.equal(measureSupportRows(matrix, [1, 1], [7.001, 0], above), null);
  assert.equal(measureSupportRows(matrix, [1, 1], [7, 2e-14], above), null);
  assert.equal(measureSupportRows(matrix, [1e308, -1e308], [-Infinity, 0], above), null);
  assert.equal(measureSupportRows(matrix, [3e307, 3e307], [7, 0], above), null);
  for (const entry of [1e-280, 1e-300]) {
    const row = { ...matrix, value: [entry, 0] };
    assert.equal(measureSupportRows(row, [1, 0], [entry, 0], above), entry === 1e-280 ? 0 : null);
  }
});
