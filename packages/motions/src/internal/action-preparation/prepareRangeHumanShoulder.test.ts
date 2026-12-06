import assert from "node:assert/strict";
import { test } from "node:test";

import { prepareRangeHumanShoulder } from "./prepareRangeHumanShoulder";

/** Whether two angles agree to 1e-12 radians. */
function near(got: number, expected: number): boolean {
  return Math.abs(got - expected) < 1e-12;
}

test("reads the angle swept between the near and far reaches", () => {
  // Upper arm 2, forearm 1: at reach 1.5 the shoulder turns acos(0.875).
  const range = prepareRangeHumanShoulder(2, 1);
  assert.ok(near(range(1, 1.5), Math.acos(0.875)));
  assert.ok(near(range(1.5, 1.5), 0));
});

test("includes the greatest turn when the tangent reach lies between the reaches", () => {
  // Both ends lie straight on the upper arm; the tangent reach sqrt(3) turns asin(1/2).
  assert.ok(near(prepareRangeHumanShoulder(2, 1)(1, 3), Math.PI / 6));
});

test("clamps the cosine when the second segment outreaches the first", () => {
  // Upper arm 1, forearm 2: reach 1 folds a half turn, reach 3 lies straight; no tangent reach.
  const range: number = prepareRangeHumanShoulder(1, 2)(1, 3);
  assert.ok(near(range, Math.PI), `${range}`);
});
