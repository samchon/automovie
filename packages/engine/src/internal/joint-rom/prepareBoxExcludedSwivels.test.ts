import type { IAutoMovieJointConstraint, IAutoMovieQuaternion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { DEFAULT_JOINT_AXES } from "../kinematics/joint-axes/DEFAULT_JOINT_AXES";
import { prepareBoxExcludedSwivels } from "./prepareBoxExcludedSwivels";

const BOX: IAutoMovieJointConstraint = {
  flexion: { min: -10, max: 10 },
  abduction: { min: -10, max: 10 },
  twist: { min: -30, max: 30 },
};

// A swivel turns the joint about the default twist axis, +y.
function yaw(angle: number): IAutoMovieQuaternion {
  return { x: 0, y: Math.sin((angle * Math.PI) / 360), z: 0, w: Math.cos((angle * Math.PI) / 360) };
}

describe("prepareBoxExcludedSwivels", () => {
  test("certifies an arc whose twist leaves the box and clears one inside it", () => {
    const blocked = prepareBoxExcludedSwivels({ basis: DEFAULT_JOINT_AXES, constraint: BOX })(yaw);
    assert.equal(blocked(60, 120), true);
    assert.equal(blocked(-10, 10), false);
  });

  test("excludes nothing on an unconstrained joint", () => {
    assert.equal(prepareBoxExcludedSwivels({ basis: DEFAULT_JOINT_AXES, constraint: null })(yaw)(0, 360), false);
  });
});
