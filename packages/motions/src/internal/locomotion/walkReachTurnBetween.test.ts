import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IWalkReachTurnBand } from "./IWalkReachTurnBand";
import { walkReachTurnBetween } from "./walkReachTurnBetween";

/** Rounding of a wrapped difference, degrees. */
const ROUNDING: number = 1e-9;

/** A whole-claim band 45 degrees either side of a heading. */
function band(heading: number): IWalkReachTurnBand {
  return { pivot: 0, heading, centre: heading, weight: 1, half: 45 };
}

describe("walkReachTurnBetween", () => {
  test("holds the pelvis in the gap between disjoint bands, from either side", () => {
    // Bands about 0 and 100 leave the gap from 45 to 55.
    for (const [left, right] of [
      [band(0), band(100)],
      [band(100), band(0)],
    ] as const)
      for (const [planned, expected] of [
        [-10, 45],
        [50, 50],
        [100, 55],
      ] as const)
        assert.equal(walkReachTurnBetween(planned, left, right), expected);
  });

  test("holds the pelvis inside both overlapping bands", () => {
    // Bands about 0 and 60 overlap from 15 to 45.
    assert.ok(Math.abs(walkReachTurnBetween(30, band(0), band(60)) - 30) <= ROUNDING);
    assert.ok(Math.abs(walkReachTurnBetween(90, band(0), band(60)) - 45) <= ROUNDING);
    assert.ok(Math.abs(walkReachTurnBetween(-30, band(0), band(60)) - 15) <= ROUNDING);
  });

  test("holds the pelvis inside the one band that claims it", () => {
    assert.ok(Math.abs(walkReachTurnBetween(80, band(0), undefined) - 45) <= ROUNDING);
    assert.ok(Math.abs(walkReachTurnBetween(80, undefined, band(0)) - 45) <= ROUNDING);
    assert.equal(walkReachTurnBetween(80, undefined, undefined), 80);
  });
});
