import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { writeHumanArms } from "./writeHumanArms";

const goal: IAutoMovieHumanLimbGoal = {
  point: { x: 0, y: 1, z: 0.3 },
  bend: { x: 0, y: 0, z: -1 },
};
const posture: IAutoMovieMotionHumanPosture = {
  root: { x: 0, y: 1, z: 0 },
  yaw: 0,
  pitch: 0,
  roll: 0,
  joints: { head: [5, 0, 0], leftUpperArm: [1, 1, 1] },
  limbs: { leftArm: goal, rightArm: goal, leftLeg: goal },
};
const arm: IAutoMovieMotionHumanArmClearance.IArm = {
  upper: [10, 20, 30],
  lower: [40, 0, 0],
  hand: [0, 5, -5],
};

describe("writeHumanArms", () => {
  test("writes one arm's joints and drops only that arm's goal", () => {
    const out: IAutoMovieMotionHumanPosture = writeHumanArms(
      posture,
      arm,
      undefined,
    );
    assert.deepEqual(out.joints, {
      head: [5, 0, 0],
      leftUpperArm: [10, 20, 30],
      leftLowerArm: [40, 0, 0],
      leftHand: [0, 5, -5],
    });
    assert.deepEqual(Object.keys(out.limbs).sort(), ["leftLeg", "rightArm"]);
  });

  test("writes both arms and keeps the legs' goals and the root", () => {
    const out: IAutoMovieMotionHumanPosture = writeHumanArms(posture, arm, arm);
    assert.deepEqual(out.joints.rightUpperArm, [10, 20, 30]);
    assert.deepEqual(out.joints.leftHand, [0, 5, -5]);
    assert.deepEqual(Object.keys(out.limbs), ["leftLeg"]);
    assert.deepEqual(out.root, posture.root);
  });

  test("leaves the given posture unchanged", () => {
    writeHumanArms(posture, arm, arm);
    assert.deepEqual(posture.joints.leftUpperArm, [1, 1, 1]);
    assert.ok(posture.limbs.leftArm === goal);
  });
});
