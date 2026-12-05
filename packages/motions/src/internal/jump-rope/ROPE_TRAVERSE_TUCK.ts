import type { IAutoMovieMotionHumanLieDown } from "@automovie/interface";

import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";

/**
 * The hanging tuck of a traverse: the hips and knees drawn up clear of what
 * the body stood on, the arms up on the line with the elbows bent, degrees.
 * Provisional: missing a measured hanging traverse posture.
 */
export const ROPE_TRAVERSE_TUCK: IAutoMovieMotionHumanLieDown.IPose = {
  pitch: 0,
  roll: 0,
  joints: {
    ...HumanHandShape("left", "fist"),
    ...HumanHandShape("right", "fist"),
    leftUpperLeg: [70, 5, 0],
    rightUpperLeg: [70, 5, 0],
    leftLowerLeg: [100, 0, 0],
    rightLowerLeg: [100, 0, 0],
    leftUpperArm: [160, 20, 0],
    rightUpperArm: [160, 20, 0],
    leftLowerArm: [30, 0, 0],
    rightLowerArm: [30, 0, 0],
  },
};
