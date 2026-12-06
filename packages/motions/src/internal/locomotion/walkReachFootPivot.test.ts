import type { IAutoMovieMotionHumanWalkFoot } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { HumanFootRotation } from "../foot-support/HumanFootRotation";
import { WALK_REACH_TWIST } from "./WALK_REACH_TWIST";
import { walkReachFootPivot } from "./walkReachFootPivot";

/** Rounding of a few angle sums, degrees. */
const ROUNDING: number = 1e-9;

function foot(pitch: number, swing?: number): IAutoMovieMotionHumanWalkFoot.IScheduled {
  return {
    placement: {
      ankle: { x: 0, y: 0.08, z: 0 },
      rotation: HumanFootRotation(0, pitch),
    },
    toes: 0,
    ...(swing === undefined ? {} : { swing: { u: swing, off: 0, on: 1 } }),
  };
}

describe("walkReachFootPivot", () => {
  // Planned 20 degrees past the twist the pelvis may turn on a foot.
  const past: number = WALK_REACH_TWIST + 20;

  test("pivots a heel raised 30 degrees through the whole excess", () => {
    assert.ok(Math.abs(walkReachFootPivot(past, foot(-30)) - 20) <= ROUNDING);
  });

  test("pivots a flat foot not at all", () => {
    assert.ok(Math.abs(walkReachFootPivot(past, foot(0))) <= ROUNDING);
  });

  test("pivots no foot in mid-swing", () => {
    assert.equal(walkReachFootPivot(past, foot(-30, 0.5)), 0);
  });
});
