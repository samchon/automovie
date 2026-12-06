import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { poseInitialHoldingArm } from "./poseInitialHoldingArm";

describe("poseInitialHoldingArm", () => {
  test("poses only the named side's upper arm, elbow flexion and a straight wrist", () => {
    assert.deepEqual(poseInitialHoldingArm("left", [10, -20, 30], 45), {
      leftUpperArm: [10, -20, 30],
      leftLowerArm: [45, 0, 0],
      leftHand: [0, 0, 0],
    });
    assert.deepEqual(poseInitialHoldingArm("right", [-5, 15, 0], 90), {
      rightUpperArm: [-5, 15, 0],
      rightLowerArm: [90, 0, 0],
      rightHand: [0, 0, 0],
    });
  });
});
