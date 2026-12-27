import assert from "node:assert/strict";
import { test } from "vitest";

import { spreadSkinShift } from "./spreadSkinShift";

test("the shifts of two vertices take their places and the third vertex keeps its own", (): void => {
  const all: Float64Array = Float64Array.of(1, 2, 3, 4, 5, 6, 7, 8, 9);
  assert.equal(spreadSkinShift(Float64Array.of(10, 11, 12, 13, 14, 15), Int32Array.of(2, 0), all), all);
  assert.deepEqual([...all], [13, 14, 15, 4, 5, 6, 10, 11, 12]);
});
