import type { IAutoMovieJointAxes, IAutoMovieJointConstraint, IAutoMovieQuaternion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSwingTwistRange } from "../kinematics/swing-twist/prepareSwingTwistRange";
import { prepareGate } from "./prepareGate";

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
const RIG = prepareSwingTwistRange("leftUpperArm", { axes: AXES }, RANGE);

// An x swing after a z twist: the swung z direction does not depend on the twist.
function rotation(swing: number, twist: number): IAutoMovieQuaternion {
  const f: number = (swing * Math.PI) / 360;
  const t: number = (twist * Math.PI) / 360;
  return { x: Math.sin(f) * Math.cos(t), y: -Math.sin(f) * Math.sin(t), z: Math.cos(f) * Math.sin(t), w: Math.cos(f) * Math.cos(t) };
}

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-8, `expected ${expected}, received ${actual}`);
}

describe("prepareGate", () => {
  test("reports nothing inside the reach and twist range", () => {
    let reports = 0;
    prepareGate(RANGE.swingTwist!, RIG)(rotation(22.5, 10), () => ++reports);
    assert.equal(reports, 0);
  });

  test("reports the swing past the reach and the twist past its range, each with its reading", () => {
    const reported: [string, number, number][] = [];
    prepareGate(RANGE.swingTwist!, RIG)(rotation(60, 20), (part, actual, overshoot) => reported.push([part, actual, overshoot]));
    assert.deepEqual(reported.map(([part]) => part), ["swing", "twist"]);
    near(reported[0]![1], 60);
    near(reported[0]![2], 15);
    near(reported[1]![1], 20);
    near(reported[1]![2], 5);
  });
});
