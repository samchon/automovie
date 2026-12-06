import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { signatureBonesReader } from "../../../../../tooling/test-runner/src/support/motions/signatureBonesReader";
import { prepareHumanSignatureHip } from "./prepareHumanSignatureHip";

test("prepareHumanSignatureHip measures the thigh from the trunk's line through the hip", () => {
  const reader = signatureBonesReader({
    neck: () => ({ x: 0, y: 1.5, z: 0 }),
    leftUpperLeg: () => ({ x: 0.1, y: 0.9, z: 0 }),
    leftLowerLeg: () => ({ x: 0.1, y: 0.9, z: 0.45 }),
    rightUpperLeg: () => ({ x: -0.1, y: 0.9, z: 0 }),
    rightLowerLeg: () => ({ x: -0.1, y: 0.45, z: 0 }),
  });
  // Left thigh horizontal forward against a trunk line from the neck through the hip.
  const trunk = { x: 0.1, y: -0.6 };
  const expected: number = (Math.acos(0 / Math.hypot(trunk.x, trunk.y)) * 180) / Math.PI;
  assert.ok(Math.abs(prepareHumanSignatureHip(reader, "left")(0) - expected) < 1e-9);
  const right: number = (Math.acos(0.6 / Math.hypot(0.1, 0.6)) * 180) / Math.PI;
  assert.ok(Math.abs(prepareHumanSignatureHip(reader, "right")(0) - right) < 1e-9);
});
