import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  prepareTrajectoryArmGoalBaseEnded,
} from "../../internal/arm-targeting/prepareTrajectoryArmGoalBaseEnded";

test("selects the owned arm chain from the trajectory?s final posture", () => {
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

  assert.deepEqual(
    prepareTrajectoryArmGoalBaseEnded("left")(POSTURE),
    { leftUpperArm: [30, 10, 0], leftLowerArm: [45, 0, 0] },
    "the arm's own chain where its trajectory ends",
  );
});
