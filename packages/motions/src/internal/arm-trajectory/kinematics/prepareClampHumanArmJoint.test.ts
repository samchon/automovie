import type { IAutoMovieJointPose } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareClampHumanArmJoint } from "./prepareClampHumanArmJoint";

/** A skeleton whose elbow bends 0 to 145 degrees and has no other axis. */
const SETUP = {
  clamp: (joint: IAutoMovieJointPose): IAutoMovieJointPose => ({
    bone: joint.bone,
    flexion: Math.min(145, Math.max(0, joint.flexion ?? 0)),
    abduction: null,
    twist: null,
  }),
};

describe("prepareClampHumanArmJoint", () => {
  const clamp = prepareClampHumanArmJoint(SETUP, "leftLowerArm");

  test("clamps each clinical angle into the skeleton's range", () => {
    assert.deepEqual(clamp([170, 0, 0]), [145, 0, 0]);
    assert.deepEqual(clamp([-10, 0, 0]), [0, 0, 0]);
    assert.deepEqual(clamp([60, 0, 0]), [60, 0, 0]);
  });

  test("reads an axis the skeleton does not have as zero", () => {
    assert.deepEqual(clamp([60, 20, -30]), [60, 0, 0]);
  });

  test("asks the skeleton about its own bone", () => {
    const asked: IAutoMovieJointPose[] = [];
    prepareClampHumanArmJoint(
      { clamp: (joint: IAutoMovieJointPose): IAutoMovieJointPose => (asked.push(joint), joint) },
      "rightUpperArm",
    )([10, 20, 30]);
    assert.deepEqual(asked, [{ bone: "rightUpperArm", flexion: 10, abduction: 20, twist: 30 }]);
  });
});
