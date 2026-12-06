import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { signatureBonesReader } from "../../../../../tooling/test-runner/src/support/motions/signatureBonesReader";
import { prepareHumanSignatureKnee } from "./prepareHumanSignatureKnee";

test("prepareHumanSignatureKnee reads each side's own three joints", () => {
  const reader = signatureBonesReader({
    leftUpperLeg: () => ({ x: 0, y: 0, z: 0 }),
    leftLowerLeg: () => ({ x: 0, y: -1, z: 0 }),
    leftFoot: () => ({ x: 0, y: -1, z: 1 }),
    rightUpperLeg: () => ({ x: 0, y: 0, z: 0 }),
    rightLowerLeg: () => ({ x: 0, y: -1, z: 0 }),
    rightFoot: () => ({ x: 0, y: -2, z: 0 }),
  });
  assert.ok(Math.abs(prepareHumanSignatureKnee(reader, "left")(0) - 90) < 1e-9);
  assert.ok(Math.abs(prepareHumanSignatureKnee(reader, "right")(0)) < 1e-9);
});
