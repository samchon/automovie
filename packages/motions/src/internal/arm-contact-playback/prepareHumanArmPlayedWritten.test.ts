import type {
  IAutoMovieHumanDigitGoal,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanArmPlayedWritten } from "./prepareHumanArmPlayedWritten";

test("writes only the played arm and removes its goals before refitting", () => {
  const left: IAutoMovieHumanLimbGoal = {
    point: { x: 0.4, y: 1, z: 0.2 },
    bend: { x: 0.5, y: 0.9, z: 0.1 },
  };
  const right: IAutoMovieHumanLimbGoal = {
    point: { x: -0.4, y: 1, z: 0.2 },
    bend: { x: -0.5, y: 0.9, z: 0.1 },
  };
  const leftIndex: IAutoMovieHumanDigitGoal = {
    point: { x: 0.5, y: 1, z: 0.2 },
    surface: "tip",
  };
  const rightIndex: IAutoMovieHumanDigitGoal = {
    point: { x: -0.5, y: 1, z: 0.2 },
    surface: "pad",
  };
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 1, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    limbs: { leftArm: left, rightArm: right },
    digits: { leftIndex, rightIndex },
    joints: { leftHand: [2, 3, 4], rightHand: [5, 6, 7] },
  };
  const arm: IAutoMovieMotionHumanArmClearance.IArm = {
    upper: [8, 9, 10],
    lower: [11, 12, 13],
    hand: [14, 15, 16],
  };
  const writtenLeft: IAutoMovieMotionHumanPosture =
    prepareHumanArmPlayedWritten("left")(posture, arm, {
      leftIndexProximal: [30, 0, 0],
    });
  const writtenRight: IAutoMovieMotionHumanPosture =
    prepareHumanArmPlayedWritten("right")(posture, arm, {
      rightIndexProximal: [40, 0, 0],
    });

  assert.deepEqual(writtenLeft.limbs, { rightArm: right });
  assert.deepEqual(writtenLeft.digits, { rightIndex });
  assert.deepEqual(writtenLeft.joints, {
    leftUpperArm: [8, 9, 10],
    leftLowerArm: [11, 12, 13],
    leftHand: [14, 15, 16],
    leftIndexProximal: [30, 0, 0],
    rightHand: [5, 6, 7],
  });
  assert.deepEqual(writtenRight.limbs, { leftArm: left });
  assert.deepEqual(writtenRight.digits, { leftIndex });
  assert.deepEqual(writtenRight.joints, {
    rightUpperArm: [8, 9, 10],
    rightLowerArm: [11, 12, 13],
    rightHand: [14, 15, 16],
    rightIndexProximal: [40, 0, 0],
    leftHand: [2, 3, 4],
  });
  assert.deepEqual(posture.limbs, { leftArm: left, rightArm: right });
  assert.deepEqual(posture.digits, { leftIndex, rightIndex });
});
