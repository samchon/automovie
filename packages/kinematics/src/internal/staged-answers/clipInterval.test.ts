import assert from "node:assert/strict";
import { test } from "vitest";

import { clipInterval } from "./clipInterval";

test("clipping preserves an interior interval and orders the nearest endpoints", () => {
  const whole = { start: 1, end: 4 };
  const inside = { start: 2, end: 4 };
  assert.equal(clipInterval(inside, whole), inside);
  for (const [start, end, low, high] of [
    [0, 5, 1, 4], [2, 0, 1, 2], [5, 3, 3, 4],
    [3, 2, 2, 3], [7, 6, 4, 4], [-1, 0, 1, 1],
  ] as const)
    assert.deepEqual(clipInterval({ start, end }, whole), { start: low, end: high });
});
