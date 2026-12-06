import type { IAutoMovieJointConstraint, IAutoMovieQuaternion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { DEFAULT_JOINT_AXES } from "../kinematics/joint-axes/DEFAULT_JOINT_AXES";
import { prepareHingedSwivelFeasible } from "./prepareHingedSwivelFeasible";

const BOX: IAutoMovieJointConstraint = {
  flexion: { min: -10, max: 10 },
  abduction: { min: -10, max: 10 },
  twist: { min: -30, max: 30 },
};

// A swivel turns the joint about the default twist axis, +y.
function yaw(angle: number): IAutoMovieQuaternion {
  return { x: 0, y: Math.sin((angle * Math.PI) / 360), z: 0, w: Math.cos((angle * Math.PI) / 360) };
}

describe("prepareHingedSwivelFeasible", () => {
  test("returns the wrapped interval where the twist stays within 30 degrees", () => {
    const admissible = prepareHingedSwivelFeasible({ basis: DEFAULT_JOINT_AXES, constraint: BOX })(yaw);
    assert.ok(admissible !== "all" && admissible.length === 1);
    assert.ok(Math.abs(admissible[0]!.from - 330) <= 0.05);
    assert.ok(Math.abs(admissible[0]!.to - 390) <= 0.05);
  });

  test("admits the whole turn on an unconstrained joint", () => {
    assert.equal(prepareHingedSwivelFeasible({ basis: DEFAULT_JOINT_AXES, constraint: null })(yaw), "all");
  });
});
