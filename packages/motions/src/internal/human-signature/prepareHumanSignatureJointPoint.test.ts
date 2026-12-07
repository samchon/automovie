import { assert, test } from "../../../../../test/src/support/unit";
import { signatureBonesReader } from "../../../../../test/src/support/motions/signatureBonesReader";
import { prepareHumanSignatureJointPoint } from "./prepareHumanSignatureJointPoint";

test("prepareHumanSignatureJointPoint reads the named bone's world position", () => {
  const bones = signatureBonesReader({ head: () => ({ x: 1, y: 2, z: 3 }), hips: () => ({ x: 0, y: 1, z: 0 }) }).motion.bones("subject")(0);
  assert.deepEqual(prepareHumanSignatureJointPoint("head")(bones), { x: 1, y: 2, z: 3 });
  assert.deepEqual(prepareHumanSignatureJointPoint("hips")(bones), { x: 0, y: 1, z: 0 });
});

test("prepareHumanSignatureJointPoint fails on a bone the moment lacks", () => {
  const bones = signatureBonesReader({ hips: () => ({ x: 0, y: 1, z: 0 }) }).motion.bones("subject")(0);
  assert.throws(() => prepareHumanSignatureJointPoint("head")(bones), /No head/);
});
