import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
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
  assert.equal(prepareUnmadeBoundCharted(false, undefined, reserve)([170, 175]), 150);
});
