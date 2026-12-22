import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareMonotonePath } from "./prepareMonotonePath";

describe("prepareMonotonePath", () => {
  // Two components at 0, 1 and 3 s: a rise that stops, and the line 2t.
  const path = prepareMonotonePath([0, 1, 3], Float64Array.of(0, 0, 4, 2, 4, 6), 2);
  const value: Float64Array = new Float64Array(2);
  const rate: Float64Array = new Float64Array(2);

  test("passes its knots and holds outside them without a rate", () => {
    path(1, value, rate);
    assert.deepEqual([...value], [4, 2]);
    path(-1, value, rate);
    assert.deepEqual([...value, ...rate], [0, 0, 0, 0]);
    path(5, value, rate);
    assert.deepEqual([...value, ...rate], [4, 6, 0, 0]);
  });

  test("keeps a stopped component still and a straight one straight", () => {
    path(2, value, rate);
    assert.deepEqual([...value, ...rate], [4, 4, 0, 2]);
  });

  test("states the rate of the value it reads", () => {
    const step: number = 1e-6;
    const after: Float64Array = new Float64Array(2);
    path(0.3 + step, after, rate);
    path(0.3, value, rate);
    assert.ok(Math.abs((after[0]! - value[0]!) / step - rate[0]!) < 1e-4);
    assert.ok(rate[0]! > 0);
  });
});
