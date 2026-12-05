import type { IAutoMovieMotionHumanLieDown } from "@automovie/interface";

/**
 * The charge and drive: low hips, the trunk driving forward.
 */
export const CHARGE: IAutoMovieMotionHumanLieDown.IPose = {
  pitch: 35,
  roll: 0,
  joints: {
    leftUpperLeg: [55, 15, 0],
    rightUpperLeg: [55, 15, 0],
    leftLowerLeg: [60, 0, 0],
    rightLowerLeg: [60, 0, 0],
  },
};
