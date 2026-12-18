import type { IAutoMovieMotionHumanLieDown } from "@automovie/interface";

/** Lying on the back, knees bent and soles flat, arms by the sides. */
export const HOOK: IAutoMovieMotionHumanLieDown.IPose = {
  pitch: -90,
  roll: 0,
  joints: {
    leftUpperLeg: [45, 5, 0],
    rightUpperLeg: [45, 5, 0],
    leftLowerLeg: [90, 0, 0],
    rightLowerLeg: [90, 0, 0],
    leftUpperArm: [0, 10, 0],
    rightUpperArm: [0, 10, 0],
    leftLowerArm: [10, 0, 0],
    rightLowerArm: [10, 0, 0],
  },
};
