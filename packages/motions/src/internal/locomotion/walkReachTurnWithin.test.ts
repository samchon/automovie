import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IWalkReachTurnBand } from "./IWalkReachTurnBand";
import { WALK_REACH_TWIST } from "./WALK_REACH_TWIST";
import { walkReachTurnWithin } from "./walkReachTurnWithin";

/** Rounding of a wrapped difference, degrees. */
const ROUNDING: number = 1e-9;

/** A band about a heading, at a claim. */
function band(heading: number, weight: number): IWalkReachTurnBand {
  return { pivot: 0, heading, centre: heading, weight, half: WALK_REACH_TWIST / weight };
}

describe("walkReachTurnWithin", () => {
  test("keeps any heading where no band claims the pelvis", () => {
    assert.equal(walkReachTurnWithin(123, undefined), 123);
  });

  test("keeps a heading inside the band and stops one outside at its edge", () => {
    const own: IWalkReachTurnBand = band(0, 1);
    assert.equal(walkReachTurnWithin(WALK_REACH_TWIST / 2, own), WALK_REACH_TWIST / 2);
    assert.ok(Math.abs(walkReachTurnWithin(WALK_REACH_TWIST + 15, own) - WALK_REACH_TWIST) <= ROUNDING);
    assert.ok(Math.abs(walkReachTurnWithin(-WALK_REACH_TWIST - 15, own) + WALK_REACH_TWIST) <= ROUNDING);
  });

  test("widens the band as the foot's claim fades", () => {
    // Half a claim doubles the allowance either way.
    const own: IWalkReachTurnBand = band(0, 0.5);
    assert.ok(Math.abs(walkReachTurnWithin(3 * WALK_REACH_TWIST, own) - 2 * WALK_REACH_TWIST) <= ROUNDING);
  });

  test("measures the heading from the band on the short way round", () => {
    // A heading a whole turn on from the edge case stops a whole turn on.
    const own: IWalkReachTurnBand = band(0, 1);
    assert.ok(
      Math.abs(walkReachTurnWithin(360 + WALK_REACH_TWIST + 15, own) - (360 + WALK_REACH_TWIST)) <= ROUNDING,
    );
  });
});
