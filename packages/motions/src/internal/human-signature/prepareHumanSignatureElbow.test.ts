import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { signatureBonesReader } from "../../../../../tooling/test-runner/src/support/motions/signatureBonesReader";
import { prepareHumanSignatureElbow } from "./prepareHumanSignatureElbow";

test("prepareHumanSignatureElbow reads each side's own three joints", () => {
  const reader = signatureBonesReader({
    leftUpperArm: () => ({ x: 0, y: 0, z: 0 }),
    leftLowerArm: () => ({ x: 0, y: -1, z: 0 }),
    leftHand: () => ({ x: 0, y: -1, z: 1 }),
    rightUpperArm: () => ({ x: 0, y: 0, z: 0 }),
    rightLowerArm: () => ({ x: 0, y: -1, z: 0 }),
    rightHand: () => ({ x: 0, y: -2, z: 0 }),
  });
  assert.ok(Math.abs(prepareHumanSignatureElbow(reader, "left")(0) - 90) < 1e-9);
  assert.ok(Math.abs(prepareHumanSignatureElbow(reader, "right")(0)) < 1e-9);
});
