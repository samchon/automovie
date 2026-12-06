import { STAND_ELBOW } from "../../jump/STAND_ELBOW";
import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHanging } from "./prepareHanging";

test("hangs both arms at the asked abduction with the standing elbow, over each side's other joints", () => {
  const hang = prepareHanging({ leftUpperArm: [9, 9, 9], leftShoulder: [1, 0, 0] }, { rightHand: [0, 5, 0] });
  assert.deepEqual(hang(7), {
    leftUpperArm: [0, 7, 0], leftLowerArm: [STAND_ELBOW, 0, 0], leftShoulder: [1, 0, 0],
    rightHand: [0, 5, 0], rightUpperArm: [0, 7, 0], rightLowerArm: [STAND_ELBOW, 0, 0],
  });
});
