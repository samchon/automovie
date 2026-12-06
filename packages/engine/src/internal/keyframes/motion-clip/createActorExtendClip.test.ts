import type { IAutoMoviePose } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { createActorExtendClip } from "./createActorExtendClip";

const REACH: IAutoMoviePose = {
  skeleton: "rig",
  root: null,
  joints: [{ bone: "leftUpperArm", flexion: 80, abduction: null, twist: null }],
};

describe("createActorExtendClip", () => {
  test("eases from rest to the pose by half the duration and holds it", () => {
    const clip = createActorExtendClip("reach", "rig", REACH, 3);
    const key = (time: number, pose: IAutoMoviePose) => ({ time, pose, expression: null, easing: "easeInOut", bezier: null });
    assert.deepEqual(clip, {
      id: "reach",
      skeleton: "rig",
      duration: 3,
      loop: "none",
      keyframes: [key(0, { skeleton: "rig", root: null, joints: [] }), key(1.5, REACH), key(3, REACH)],
    });
    assert.equal(clip.keyframes[1]!.pose, REACH);
    assert.equal(clip.keyframes[2]!.pose, REACH);
  });
});
