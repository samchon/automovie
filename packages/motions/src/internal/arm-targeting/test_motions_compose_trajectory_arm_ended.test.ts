import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";
import { assert } from "../../../../../test/src/support/unit";

import { prepareTrajectoryArmGoalBaseEnded } from "./prepareTrajectoryArmGoalBaseEnded";

/** A posture with both arms and a knee bent. */
const POSTURE: IAutoMovieMotionHumanPosture = {
  root: { x: 0, y: 0.9, z: 0 },
  yaw: 0,
  pitch: 0,
  roll: 0,
  joints: {
    leftUpperArm: [30, 10, 0],
    leftLowerArm: [45, 0, 0],
    rightUpperArm: [-20, 5, 0],
    leftLowerLeg: [60, 0, 0],
  },
  limbs: {},
};

export function test_motions_compose_trajectory_arm_ended(): void {
  assert.deepEqual(
    prepareTrajectoryArmGoalBaseEnded("left")(POSTURE),
    { leftUpperArm: [30, 10, 0], leftLowerArm: [45, 0, 0] },
    "the arm's own chain where its trajectory ends",
  );
}
