import type { IAutoMovieMotionHumanLieDown } from "@automovie/interface";

import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";

/**
 * A monkey crawl's posture under the rope: lying back along it, the hips and
 * knees bent so the hooked ankles reach it behind, the arms up to the hands,
 * degrees. Provisional angles: missing a measured monkey-crawl posture.
 */
export const ROPE_TRAVERSE_MONKEY: IAutoMovieMotionHumanLieDown.IPose = {
  pitch: -90,
  roll: 0,
  joints: {
    ...HumanHandShape("left", "fist"),
    ...HumanHandShape("right", "fist"),
    leftUpperLeg: [80, 0, 0],
    rightUpperLeg: [80, 0, 0],
    leftLowerLeg: [60, 0, 0],
    rightLowerLeg: [60, 0, 0],
    leftUpperArm: [170, 10, 0],
    rightUpperArm: [170, 10, 0],
    leftLowerArm: [20, 0, 0],
    rightLowerArm: [20, 0, 0],
  },
};
