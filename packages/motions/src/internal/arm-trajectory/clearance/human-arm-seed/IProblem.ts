import type { IAutoMovieMotionHumanArmClearance } from "@automovie/interface";

import type { IHumanArmTrajectoryContextProblem } from "../../kinematics/IHumanArmTrajectoryContextProblem";

/**
 * What the seed reads.
 */
export interface IProblem extends IHumanArmTrajectoryContextProblem {
  /**
   * Each arm and its optional first inverse-kinematics seed.
   */
  arms: readonly (IHumanArmTrajectoryContextProblem["arms"][number] & {
    /**
     * The law's goal pose for the arm.
     */
    guess?: IAutoMovieMotionHumanArmClearance.IArm;
  })[];
}
