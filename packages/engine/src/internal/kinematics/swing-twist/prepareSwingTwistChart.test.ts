import type { IAutoMovieJointAxes, IAutoMovieJointConstraint, IAutoMovieQuaternion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareSwingTwistChart } from "./prepareSwingTwistChart";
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

describe("prepareSwingTwistChart", () => {
  test("places a rotation inside the reach on the unit disc by its share of the radius, with its twist", () => {
    // 22.5 of a 45 degree reach about +x lands halfway toward -y.
    const chart = prepareSwingTwistChart(RANGE, RIG)(rotation(22.5, 10));
    near(chart.x, 0);
    near(chart.y, -0.5);
    near(chart.twist, 10);
  });
});
