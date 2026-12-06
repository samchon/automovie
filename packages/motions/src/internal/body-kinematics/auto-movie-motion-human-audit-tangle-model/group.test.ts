import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { group } from "./group";

describe("group", () => {
  test("joins a hand with its fingers and a foot with its toes", () => {
    assert.deepEqual(
      [group("leftIndexDistal"), group("leftHand"), group("rightThumbProximal"), group("rightToes"), group("leftFoot")],
      ["leftHand", "leftHand", "rightHand", "rightFoot", "leftFoot"],
    );
  });

  test("keeps every other bone as its own part", () => {
    assert.deepEqual(
      [group("rightLowerArm"), group("leftUpperLeg"), group("head"), group("hips")],
      ["rightLowerArm", "leftUpperLeg", "head", "hips"],
    );
  });
});
