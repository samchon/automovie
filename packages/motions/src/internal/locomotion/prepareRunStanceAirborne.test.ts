import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareRunStanceAirborne } from "./prepareRunStanceAirborne";

/** Rounding of a quintic weight, metres. */
const ROUNDING: number = 1e-12;

describe("prepareRunStanceAirborne", () => {
  const claim = prepareRunStanceAirborne([0.02, 0.06]);

  test("passes from the toe-off claim to the heel-strike claim", () => {
    assert.ok(Math.abs(claim(0) - 0.02) <= ROUNDING);
    assert.ok(Math.abs(claim(1) - 0.06) <= ROUNDING);
    // The minimum-jerk weight 10u^3 - 15u^4 + 6u^5 is a half at mid-swing.
    assert.ok(Math.abs(claim(0.5) - 0.04) <= ROUNDING);
    // At a quarter it is 10/64 - 15/256 + 6/1024 = 0.103515625.
    assert.ok(Math.abs(claim(0.25) - (0.02 + 0.04 * 0.103515625)) <= ROUNDING);
  });

  test("holds each end claim outside the swing", () => {
    assert.ok(Math.abs(claim(-0.5) - 0.02) <= ROUNDING);
    assert.ok(Math.abs(claim(1.5) - 0.06) <= ROUNDING);
  });

  test("leaves both contacts at rest", () => {
    // The weight's rate is 30u^2(1-u)^2: a step of 1e-3 moves under 1e-8.
    assert.ok(Math.abs(claim(1e-3) - claim(0)) < 1e-9);
    assert.ok(Math.abs(claim(1) - claim(1 - 1e-3)) < 1e-9);
  });
});
