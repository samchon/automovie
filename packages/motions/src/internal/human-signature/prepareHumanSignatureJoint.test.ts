import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { signatureBonesReader } from "../../../../../tooling/test-runner/src/support/motions/signatureBonesReader";
import { prepareHumanSignatureJoint } from "./prepareHumanSignatureJoint";

test("prepareHumanSignatureJoint follows the joint through film seconds, resolving only when read", () => {
  const reads: number[] = [];
  const joint = prepareHumanSignatureJoint(signatureBonesReader({ leftHand: (t) => ({ x: t, y: 2 * t, z: 0 }) }, 1, reads), "leftHand");
  assert.deepEqual(reads, []);
  assert.deepEqual(joint(0.5), { x: 0.5, y: 1, z: 0 });
  assert.deepEqual(joint(0.25), { x: 0.25, y: 0.5, z: 0 });
  assert.deepEqual(reads, [0.5, 0.25]);
});
