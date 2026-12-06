import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { keyed } from "./keyed";

describe("keyed", () => {
  test("keys both sides' limbs alike at the given tilt, unrolled", () => {
    const pose = keyed(40, { hip: 90, knee: -120, ankle: 15, shoulder: 35 });
    assert.equal(pose.pitch, 40);
    assert.equal(pose.roll, 0);
    for (const [left, right] of [
      ["leftUpperLeg", "rightUpperLeg"],
      ["leftLowerLeg", "rightLowerLeg"],
      ["leftFoot", "rightFoot"],
      ["leftUpperArm", "rightUpperArm"],
      ["leftLowerArm", "rightLowerArm"],
    ] as const)
      assert.deepEqual(pose.joints[left], pose.joints[right], left);
    assert.equal(pose.joints.leftUpperLeg![0], 90);
    assert.equal(pose.joints.leftLowerLeg![0], -120);
    assert.equal(pose.joints.leftFoot![0], 15);
    assert.equal(pose.joints.leftUpperArm![0], 35);
  });
});
