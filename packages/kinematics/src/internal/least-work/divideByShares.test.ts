import assert from "node:assert/strict";
import { test } from "vitest";

import { divideByShares } from "./divideByShares";

test("a coordinate with zero share takes the excess before any range is exceeded", () => {
  const a = { least: 0, most: 1, share: 1 };
  const b = { least: 0, most: 2, share: 0 };
  assert.deepEqual(divideByShares([a, b], 2), [1, 1]);
  assert.deepEqual(divideByShares([b, a], 2), [1, 1]);
  assert.deepEqual(divideByShares([a, b, b], 4), [1, 1.5, 1.5]);
  assert.deepEqual(divideByShares([b, a], 4), [2, 2]);
  assert.deepEqual(divideByShares([a, b], -1), [-1, 0]);
});

test("clipping one side can free a coordinate at the other limit", () => {
  const a = { least: 3, most: 10, share: 0.5 };
  const b = { least: -10, most: -1, share: 0.5 };
  assert.deepEqual(divideByShares([a, b], 0), [3, -3]);
  assert.deepEqual(divideByShares([b, a], 2), [-1, 3]);
  assert.deepEqual(divideByShares([a, b], 4), [5, -1]);
  assert.deepEqual(divideByShares([b, a], -8), [-10.5, 2.5]);
});
