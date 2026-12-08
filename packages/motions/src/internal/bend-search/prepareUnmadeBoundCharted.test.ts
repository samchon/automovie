import assert from "node:assert/strict";
import { test } from "vitest";
import { NONE } from "./NONE";
import { prepareUnmadeBoundCharted } from "./prepareUnmadeBoundCharted";

test("charts nothing without a reserve", () => {
  assert.equal(prepareUnmadeBoundCharted(false, undefined, null), NONE);
});

test("charts how far the nearer of the interval and its alternate stays outside the reserve", () => {
  const reserve = { lo: 0, hi: 20 };
  assert.equal(prepareUnmadeBoundCharted(false, undefined, reserve)([30, 50]), 10);
  assert.equal(prepareUnmadeBoundCharted(false, undefined, reserve)([5, 50]), 0);
  // A middle joint's alternate mirrors about 90: [170, 175] becomes [5, 10], inside the reserve.
  assert.equal(prepareUnmadeBoundCharted(true, undefined, reserve)([170, 175]), 0);
  // Non-middle alternate shifts by 180 mod 360: [170, 175] -> [350, 355] (= [-10, -5]), 5 deg outside [0, 20].
  assert.equal(prepareUnmadeBoundCharted(false, undefined, reserve)([170, 175]), 5);
  // [90, 95] shifts to [270, 275] (= [-90, -85]), staying 70 deg outside [0, 20].
  assert.equal(prepareUnmadeBoundCharted(false, undefined, reserve)([90, 95]), 70);
});
