import { limbOf } from "./limbOf";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

test("assigns arm, hand and finger bones to their arm, and leg bones to their leg", () => {
  assert.equal(limbOf("leftUpperArm"), "leftArm");
  assert.equal(limbOf("leftHand"), "leftArm");
  assert.equal(limbOf("rightIndexDistal"), "rightArm");
  assert.equal(limbOf("rightLowerLeg"), "rightLeg");
  assert.equal(limbOf("leftFoot"), "leftLeg");
});

test("names no limb for the hips, spine or head", () => {
  for (const bone of ["hips", "spine", "chest", "neck", "head"] as const) assert.equal(limbOf(bone), undefined, bone);
});
