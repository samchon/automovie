import type { IAutoMovieMotionHumanLieDown } from "@automovie/interface";

/**
 * The shikiri crouch: hips low and wide, the trunk forward over the fists.
 */
export const CROUCH: IAutoMovieMotionHumanLieDown.IPose = {
  pitch: 50,
  roll: 0,
  joints: {
    leftUpperLeg: [100, 25, 0],
    rightUpperLeg: [100, 25, 0],
    leftLowerLeg: [115, 0, 0],
    rightLowerLeg: [115, 0, 0],
    leftUpperArm: [35, 8, 0],
    rightUpperArm: [35, 8, 0],
    leftLowerArm: [10, 0, 0],
    rightLowerArm: [10, 0, 0],
  },
};
