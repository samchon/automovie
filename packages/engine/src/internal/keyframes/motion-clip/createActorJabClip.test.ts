import type { IAutoMoviePose } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { createActorJabClip } from "./createActorJabClip";

const STRIKE: IAutoMoviePose = {
  skeleton: "rig",
  root: null,
  joints: [{ bone: "rightUpperArm", flexion: 90, abduction: null, twist: null }],
};

describe("createActorJabClip", () => {
  test("eases from rest into the strike at 40% and back to rest", () => {
    const clip = createActorJabClip("jab", "rig", STRIKE, 1.5);
    const rest = { skeleton: "rig", root: null, joints: [] };
    assert.deepEqual(clip, {
      id: "jab",
      skeleton: "rig",
      duration: 1.5,
      loop: "none",
      keyframes: [
        { time: 0, pose: rest, expression: null, easing: "easeIn", bezier: null },
        { time: 1.5 * 0.4, pose: STRIKE, expression: null, easing: "easeOut", bezier: null },
        { time: 1.5, pose: rest, expression: null, easing: "easeInOut", bezier: null },
      ],
    });
  });

  test("borrows the strike pose and shares one rest pose", () => {
    const clip = createActorJabClip("jab", "rig", STRIKE, 1);
    assert.equal(clip.keyframes[1]!.pose, STRIKE);
    assert.equal(clip.keyframes[0]!.pose, clip.keyframes[2]!.pose);
  });
});
