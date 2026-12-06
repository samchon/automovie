import type { IAutoMovieMotionHumanWalkFoot } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { HumanFootRotation } from "../foot-support/HumanFootRotation";
import { walkReachWeight } from "./walkReachWeight";

/** Rounding of a minimum-jerk share, unitless. */
const ROUNDING: number = 1e-9;

function foot(swing?: number): IAutoMovieMotionHumanWalkFoot.IScheduled {
  return {
    placement: {
      ankle: { x: 0, y: 0.08, z: 0 },
      rotation: HumanFootRotation(0, 0),
    },
    toes: 0,
    ...(swing === undefined ? {} : { swing: { u: swing, off: 0, on: 1 } }),
  };
}

describe("walkReachWeight", () => {
  test("claims a standing foot whole", () => {
    assert.equal(walkReachWeight(foot()), 1);
  });

  test("fades the claim by minimum jerk over each end of a swing", () => {
    // An eighth into the swing is halfway through its fade: 1 - s(0.5) = 0.5,
    // and seven eighths in is its mirror.
    assert.ok(Math.abs(walkReachWeight(foot(0.125)) - 0.5) <= ROUNDING);
    assert.ok(Math.abs(walkReachWeight(foot(0.875)) - 0.5) <= ROUNDING);
  });

  test("claims nothing in mid-swing", () => {
    assert.equal(walkReachWeight(foot(0.5)), 0);
  });
});
