import type { AutoMovieHumanoidBone, IAutoMovieMotionHumanLieDown } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { GET_UP_POSES } from "./GET_UP_POSES";
import { getUpHalfKneelingPose } from "./getUpHalfKneelingPose";

describe("getUpHalfKneelingPose", () => {
  function mirrored(bone: string): AutoMovieHumanoidBone {
    return (bone.startsWith("left")
      ? `right${bone.slice(4)}`
      : bone.startsWith("right")
        ? `left${bone.slice(5)}`
        : bone) as AutoMovieHumanoidBone;
  }

  test("kneels on the right knee with the right foot ahead for a right lead", () => {
    assert.equal(getUpHalfKneelingPose("right"), GET_UP_POSES.halfKneel);
  });

  test("mirrors the right lead's clinical angles across the sides for a left lead", () => {
    const right: IAutoMovieMotionHumanLieDown.IPose = GET_UP_POSES.halfKneel;
    const left: IAutoMovieMotionHumanLieDown.IPose = getUpHalfKneelingPose("left");
    assert.equal(left.pitch, right.pitch);
    assert.equal(left.roll, right.roll);
    const bones: string[] = Object.keys(right.joints);
    assert.deepEqual(Object.keys(left.joints).sort(), bones.map(mirrored).sort());
    for (const bone of bones as AutoMovieHumanoidBone[])
      assert.deepEqual(left.joints[mirrored(bone)], right.joints[bone], bone);
  });
});
