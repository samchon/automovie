import type { IAutoMovieMotionHumanWalkFoot } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { HumanFootRotation } from "../foot-support/HumanFootRotation";
import { WALK_REACH_TWIST } from "./WALK_REACH_TWIST";
import { walkReachTurnBand } from "./walkReachTurnBand";

/** Rounding of a few angle sums, degrees. */
const ROUNDING: number = 1e-9;

function foot(heading: number, pitch: number, swing?: number): IAutoMovieMotionHumanWalkFoot.IScheduled {
  return {
    placement: {
      ankle: { x: 0, y: 0.08, z: 0 },
      rotation: HumanFootRotation(heading, pitch),
    },
    toes: 0,
    ...(swing === undefined ? {} : { swing: { u: swing, off: 0, on: 1 } }),
  };
}

describe("walkReachTurnBand", () => {
  test("gives a foot in mid-swing no band", () => {
    assert.equal(walkReachTurnBand(10, foot(0, 0, 0.5)), undefined);
  });

  test("bands a standing flat foot about its heading, the twist either way", () => {
    const band = walkReachTurnBand(10, foot(0, 0))!;
    assert.equal(band.weight, 1);
    assert.ok(Math.abs(band.pivot) <= ROUNDING);
    assert.ok(Math.abs(band.heading) <= ROUNDING);
    assert.ok(Math.abs(band.half - WALK_REACH_TWIST) <= ROUNDING);
  });

  test("centres the band beside the planned heading, a whole turn from the foot's", () => {
    const band = walkReachTurnBand(350, foot(0, 0))!;
    assert.ok(Math.abs(band.centre - 360) <= ROUNDING);
  });

  test("turns a raised heel's band by its pivot", () => {
    // 20 past the twist on a heel up 30 degrees pivots the whole 20.
    const band = walkReachTurnBand(WALK_REACH_TWIST + 20, foot(0, -30))!;
    assert.ok(Math.abs(band.pivot - 20) <= ROUNDING);
    assert.ok(Math.abs(band.heading - 20) <= ROUNDING);
  });

  test("widens the band as an ending swing's claim fades in", () => {
    // An eighth into a swing claims half: the band doubles.
    const band = walkReachTurnBand(0, foot(0, 0, 0.125))!;
    assert.ok(Math.abs(band.weight - 0.5) <= ROUNDING);
    assert.ok(Math.abs(band.half - 2 * WALK_REACH_TWIST) <= ROUNDING);
  });
});
