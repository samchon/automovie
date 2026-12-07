import assert from "node:assert/strict";
import { test } from "vitest";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { prepareHumanBodyChains } from "./prepareHumanBodyChains";

test("prepares all four limb chains of a whole skeleton", async () => {
  const body = await humanFixtureBody("m-average");
  assert.deepEqual(Object.keys(prepareHumanBodyChains(body.skeleton, body.poseResolution)).sort(), ["leftArm", "leftLeg", "rightArm", "rightLeg"]);
});

test("leaves out the chain of a limb whose effector the skeleton lacks", async () => {
  const body = await humanFixtureBody("m-average");
  const skeleton = { ...body.skeleton, bones: body.skeleton.bones.filter((bone) => bone.bone !== "leftHand") };
  assert.deepEqual(Object.keys(prepareHumanBodyChains(skeleton, body.poseResolution)).sort(), ["leftLeg", "rightArm", "rightLeg"]);
});
