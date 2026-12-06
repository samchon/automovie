import type { IAutoMovieJointAxes, IAutoMovieJointConstraint, IAutoMovieQuaternion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareSwingTwistBlend } from "./prepareSwingTwistBlend";
import { prepareSwingTwistRange } from "./prepareSwingTwistRange";

const AXES: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
};
// A 45 degree circular reach with twist held to 15 degrees either way.
const RANGE: IAutoMovieJointConstraint = {
  flexion: { min: -90, max: 90 },
  abduction: { min: -90, max: 90 },
  twist: { min: -180, max: 180 },
  swingTwist: { twist: { min: -15, max: 15 }, reach: 45 },
};

function near(actual: number, expected: number, tolerance: number = 1e-8): void {
  assert.ok(Math.abs(actual - expected) <= tolerance, `expected ${expected}, received ${actual}`);
}

// An x swing after a z twist: the swung z direction does not depend on the twist.
function rotation(swing: number, twist: number): IAutoMovieQuaternion {
  const f: number = (swing * Math.PI) / 360;
  const t: number = (twist * Math.PI) / 360;
  return {
    x: Math.sin(f) * Math.cos(t),
    y: -Math.sin(f) * Math.sin(t),
    z: Math.cos(f) * Math.sin(t),
    w: Math.cos(f) * Math.cos(t),
  };
}

const RIG = prepareSwingTwistRange("leftUpperArm", { axes: AXES }, RANGE);

describe("prepareSwingTwistBlend", () => {
  test("blends through the chart from one rotation to the other", () => {
    const blend = prepareSwingTwistBlend(RANGE, RIG)(rotation(22.5, 10), rotation(-22.5, -10));
    // Halfway through the chart is the rest rotation.
    for (const [time, expected] of [
      [0, rotation(22.5, 10)],
      [0.5, rotation(0, 0)],
      [1, rotation(-22.5, -10)],
    ] as const) {
      const mixed: IAutoMovieQuaternion = blend(time);
      for (const axis of ["x", "y", "z", "w"] as const) near(mixed[axis], expected[axis]);
    }
  });
});
