import type { IAutoMoviePose } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { createDynamicActorExtendClip } from "./createDynamicActorExtendClip";

const REACH: IAutoMoviePose = {
  skeleton: "source",
  root: null,
  joints: [{ bone: "leftUpperArm", flexion: 80, abduction: 16, twist: 8 }],
};

describe("createDynamicActorExtendClip", () => {
  test("eases the arm in and out to full extension at half the clip, then holds it", () => {
    const clip = createDynamicActorExtendClip({ id: "extend", skeleton: "rig", duration: 1, poseAt: () => REACH })!;
    // The halfway landmark is already a 24 Hz key.
    assert.equal(clip.keyframes.length, 25);
    const at = (t: number) => clip.keyframes.find((key) => key.time === t)!.pose;
    assert.deepEqual(at(0).joints, []);
    // easeInOut at a quarter of the ramp is 2·(1/4)² = 1/8; at half the ramp, 1/2.
    assert.deepEqual(at(0.125).joints, [{ bone: "leftUpperArm", flexion: 10, abduction: 2, twist: 1 }]);
    assert.deepEqual(at(0.25).joints, [{ bone: "leftUpperArm", flexion: 40, abduction: 8, twist: 4 }]);
    assert.deepEqual(at(0.5).joints, [{ bone: "leftUpperArm", flexion: 80, abduction: 16, twist: 8 }]);
    assert.deepEqual(at(1).joints, at(0.5).joints);
    assert.equal(at(1).skeleton, "rig");
  });

  test("gives no clip when the source pose is unavailable", () => {
    assert.equal(createDynamicActorExtendClip({ id: "extend", skeleton: "rig", duration: 1, poseAt: () => null }), null);
  });
});
