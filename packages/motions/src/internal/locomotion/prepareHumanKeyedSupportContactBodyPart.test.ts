import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareHumanKeyedSupportContactBodyPart as part } from "./prepareHumanKeyedSupportContactBodyPart";

test("reads the hips as the seat, or the back where the region is behind", () => {
  assert.equal(part("seat", "hips"), "seat");
  assert.equal(part("lowerBack", "hips"), "back");
  assert.equal(part("kidneyLeft", "hips"), "back");
});

test("reads the trunk as the chest, or the back where the region is behind", () => {
  assert.equal(part("sternum", "chest"), "chest");
  assert.equal(part("abdomen", "spine"), "chest");
  assert.equal(part("upperBack", "upperChest"), "back");
  assert.equal(part("yoke", "chest"), "back");
});

test("reads the head and neck as the head", () => {
  assert.equal(part("headBack", "head"), "head");
  assert.equal(part("nape", "neck"), "head");
});

test("reads a limb bone as that side's segment", () => {
  assert.equal(part("seat", "leftToes"), "leftFoot");
  assert.equal(part("seat", "rightUpperLeg"), "rightUpperLeg");
  assert.equal(part("seat", "leftLowerLeg"), "leftLowerLeg");
  assert.equal(part("seat", "rightLowerArm"), "rightLowerArm");
  assert.equal(part("seat", "leftShoulder"), "leftUpperArm");
  assert.equal(part("seat", "rightIndexDistal"), "rightHand");
});
