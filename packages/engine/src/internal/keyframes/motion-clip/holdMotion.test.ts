import type { IAutoMoviePose } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { holdMotion } from "./holdMotion";

const POSE: IAutoMoviePose = {
  skeleton: "source",
  root: { translation: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
  joints: [{ bone: "spine", flexion: 10, abduction: null, twist: null }],
};

describe("holdMotion", () => {
  test("holds the pose between two linear keys on the target skeleton", () => {
    const motion = holdMotion("hold", "rig", POSE, 2);
    const held = { ...POSE, skeleton: "rig" };
    assert.deepEqual(motion, {
      id: "hold",
      skeleton: "rig",
      duration: 2,
      loop: "none",
      keyframes: [
        { time: 0, pose: held, expression: null, easing: "linear", bezier: null },
        { time: 2, pose: held, expression: null, easing: "linear", bezier: null },
      ],
    });
    assert.equal(POSE.skeleton, "source");
    // Each key copies the pose shallowly: distinct records, shared joints.
    assert.notEqual(motion.keyframes[0]!.pose, motion.keyframes[1]!.pose);
    assert.equal(motion.keyframes[0]!.pose.joints, POSE.joints);
  });

  test("refuses a duration that is not positive", () => {
    assert.throws(() => holdMotion("hold", "rig", POSE, 0), /hold duration must be positive/);
    assert.throws(() => holdMotion("hold", "rig", POSE, -1), /hold duration must be positive/);
  });
});
