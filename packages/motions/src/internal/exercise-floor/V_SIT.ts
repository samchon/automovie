import type { IAutoMovieMotionHumanLieDown } from "@automovie/interface";

/** Sitting on the floor leaning back, knees bent, hands clasped before the chest. */
export const V_SIT: IAutoMovieMotionHumanLieDown.IPose = {
  pitch: -40,
  roll: 0,
  joints: {
    leftUpperLeg: [80, 5, 0],
    rightUpperLeg: [80, 5, 0],
    leftLowerLeg: [90, 0, 0],
    rightLowerLeg: [90, 0, 0],
    leftUpperArm: [50, 0, 0],
    rightUpperArm: [50, 0, 0],
    leftLowerArm: [70, 0, 0],
    rightLowerArm: [70, 0, 0],
  },
};
