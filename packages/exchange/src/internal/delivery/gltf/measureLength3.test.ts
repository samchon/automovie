import assert from "node:assert/strict";
import { test } from "vitest";

import { measureLength3 } from "./measureLength3";

test("measureLength3 keeps lengths whose squares leave binary64", (): void => {
  for (const scale of [1, 1e-200, 1e200, 2 ** -511, 2 ** 510, 2 ** -520, 2 ** 520]) {
    const length: number = measureLength3(3 * scale, 4 * scale, 0);
    assert.ok(Math.abs(length / (5 * scale) - 1) <= 2 ** -51, `${scale}`);
  }
  assert.ok(Math.abs(measureLength3(1e308, 1e308, 0) / (1e308 * Math.SQRT2) - 1) <= 2 ** -51);
  assert.ok(Math.abs(measureLength3(1e307, 1e307, 1e307) / (1e307 * Math.sqrt(3)) - 1) <= 2 ** -51);
  assert.deepEqual([measureLength3(0, 0, 0), measureLength3(0, -Infinity, 0)], [0, Infinity]);
  assert.ok(Number.isNaN(measureLength3(0, NaN, 1)));
});
