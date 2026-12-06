import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { TRAJECTORY_SWIVEL_STRIDES_ACCEPT } from "./TRAJECTORY_SWIVEL_STRIDES_ACCEPT";
import { trajectorySwivelStridesAfter } from "./trajectorySwivelStridesAfter";

// Hairer, Norsett and Wanner (1993, section II.4): next = m min(facmax,
// fac sqrt(accept / miss)), fac = 0.9, facmax = 2, at least one frame.
describe("trajectorySwivelStridesAfter", () => {
  test("doubles a stride that missed nothing, and keeps it right after a refusal", () => {
    assert.equal(trajectorySwivelStridesAfter(8, 0, false), 16);
    assert.equal(trajectorySwivelStridesAfter(8, 0, true), 8);
  });

  test("scales by the safety factor times the square root of the accepted miss over the miss", () => {
    // A miss of a quarter the bound: 0.9 * 2 = 1.8.
    assert.equal(trajectorySwivelStridesAfter(10, TRAJECTORY_SWIVEL_STRIDES_ACCEPT / 4, false), 18);
    // A miss of four times the bound: 0.9 / 2 = 0.45.
    assert.equal(trajectorySwivelStridesAfter(10, 4 * TRAJECTORY_SWIVEL_STRIDES_ACCEPT, true), 4);
  });

  test("never falls below one frame, even where the stride cannot stand", () => {
    assert.equal(trajectorySwivelStridesAfter(3, Infinity, true), 1);
  });
});
