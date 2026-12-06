import type { IAutoMovieMotionHumanArmClearance } from "@automovie/interface";

/**
 * Both arms' angles.
 */
export interface IArms {
  left: IAutoMovieMotionHumanArmClearance.IArm;
  right: IAutoMovieMotionHumanArmClearance.IArm;
}
