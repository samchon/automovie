import type { IAutoMoviePose } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { createDynamicActorPoseClip } from "./createDynamicActorPoseClip";

// The pose at t bends the right elbow t degrees.
function poseAt(t: number): IAutoMoviePose {
  return { skeleton: "rig", root: null, joints: [{ bone: "rightLowerArm", flexion: t, abduction: null, twist: null }] };
}

describe("createDynamicActorPoseClip", () => {
  test("keys the pose at 24 Hz and at each landmark with linear easing", () => {
    // 0.125 s needs ceil(3) + 1 = 4 evenly spaced keys; the 0.05 s landmark falls between two.
    const clip = createDynamicActorPoseClip({ id: "reach", skeleton: "rig", duration: 0.125, poseAt, landmarks: [0.05] })!;
    assert.equal(clip.id, "reach");
    assert.equal(clip.skeleton, "rig");
    assert.equal(clip.duration, 0.125);
    assert.equal(clip.loop, "none");
    const times = [0, 0.125 / 3, 0.05, 0.25 / 3, 0.125];
    assert.deepEqual(clip.keyframes.map((key) => key.time), times);
    assert.deepEqual(
      clip.keyframes.map((key) => [key.easing, key.expression, key.bezier, key.pose.joints[0]!.flexion]),
      times.map((t) => ["linear", null, null, t]),
    );
  });

  test("keys at least both ends of a very short clip", () => {
    const clip = createDynamicActorPoseClip({ id: "tap", skeleton: "rig", duration: 0.01, poseAt })!;
    assert.deepEqual(clip.keyframes.map((key) => key.time), [0, 0.01]);
  });

  test("gives no clip when any keyed pose is unavailable", () => {
    const clip = createDynamicActorPoseClip({
      id: "lost",
      skeleton: "rig",
      duration: 0.125,
      poseAt: (t: number) => (t > 0.1 ? null : poseAt(t)),
    });
    assert.equal(clip, null);
  });
});
