import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { lastChainJoints } from "./lastChainJoints";

const chain = { upper: "leftUpperArm" as const, lower: "leftLowerArm" as const, effector: "leftHand" as const };

describe("lastChainJoints", () => {
  test("reads the last record of each chain bone", () => {
    const late = { bone: "leftLowerArm" as const, flexion: 40, abduction: null, twist: 5 };
    const upper = { bone: "leftUpperArm" as const, flexion: 1, abduction: 2, twist: 3 };
    const pose = {
      skeleton: "humanoid",
      root: null,
      joints: [{ bone: "leftLowerArm" as const, flexion: 10, abduction: null, twist: 0 }, upper, late],
    };
    const joints = lastChainJoints(pose, chain);
    assert.equal(joints.upper, upper);
    assert.equal(joints.lower, late);
  });

  test("reads null angles for an absent bone", () => {
    const joints = lastChainJoints({ skeleton: "humanoid", root: null, joints: [] }, chain);
    assert.deepEqual(joints.lower, { bone: "leftLowerArm", flexion: null, abduction: null, twist: null });
  });
});
