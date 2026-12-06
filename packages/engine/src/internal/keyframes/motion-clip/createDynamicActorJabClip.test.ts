import type { IAutoMoviePose } from "@automovie/interface";

import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { createDynamicActorJabClip } from "./createDynamicActorJabClip";

const STRIKE: IAutoMoviePose = {
  skeleton: "source",
  root: { translation: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
  joints: [{ bone: "rightUpperArm", flexion: 90, abduction: 10, twist: -20 }],
};

// Ease in (u²) to the peak at 40%, then retract by the complement of an ease out, (1 − u)².
function weight(t: number): number {
  return t < 0.4 ? (t / 0.4) ** 2 : (1 - (t - 0.4) / 0.6) ** 2;
}

describe("createDynamicActorJabClip", () => {
  test("weights the arm pose up to full at 40% of the clip and back to rest", () => {
    const clip = createDynamicActorJabClip({ id: "jab", skeleton: "rig", duration: 1, poseAt: () => STRIKE })!;
    // 25 keys at 24 Hz plus the 0.4 s peak landmark.
    assert.equal(clip.keyframes.length, 26);
    assert.ok(clip.keyframes.some((key) => key.time === 0.4));
    for (const key of clip.keyframes) {
      const w: number = weight(key.time);
      assert.equal(key.pose.skeleton, "rig");
      assert.equal(key.pose.root, null);
      if (key.time === 0 || key.time === 1) assert.deepEqual(key.pose.joints, [], `${key.time}`);
      else {
        const joint = key.pose.joints[0]!;
        assert.equal(joint.bone, "rightUpperArm");
        assert.ok(nclose(joint.flexion!, 90 * w, 1e-12), `${key.time}: ${joint.flexion}`);
        assert.ok(nclose(joint.abduction!, 10 * w, 1e-12), `${key.time}`);
        assert.ok(nclose(joint.twist!, -20 * w, 1e-12), `${key.time}`);
      }
    }
    assert.equal(clip.keyframes.find((key) => key.time === 0.4)!.pose.joints[0]!.flexion, 90);
  });

  test("gives no clip when the source pose is unavailable", () => {
    assert.equal(createDynamicActorJabClip({ id: "jab", skeleton: "rig", duration: 1, poseAt: () => null }), null);
  });
});
