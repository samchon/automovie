import assert from "node:assert/strict";
import { test } from "vitest";

import { looseSpeed } from "./looseSpeed";

test("a cloth is as fast as its points are in the mean", (): void => {
  // One of two points rests, and the other one goes 5 m/s.
  assert.ok(Math.abs(looseSpeed(Float32Array.of(0, 0, 0, 0, 3, 4)) - 5 / Math.SQRT2) < 1e-12);
  assert.equal(looseSpeed(new Float32Array()), 0);
});
