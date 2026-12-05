import type { IAutoMovieMotionHumanActionPlan } from "@automovie/interface";
import type { ITrajectoryArmGoalContext } from "../../arm-targeting/ITrajectoryArmGoalContext";

import type { IDrape as ILieTogetherDrapeDrape } from "./IDrape";

/**
 * The trajectory's members beside the plan.
 */
export interface ITrajectory {
  /**
   * The spooning body and the pose it lies down from, whose arm the trajectory
   * leaves from (ITrajectoryArmGoalContext).
   */
  context: ITrajectoryArmGoalContext;

  /**
   * The lying plan, whose posture writes the rest's goal throughout.
   */
  plan: IAutoMovieMotionHumanActionPlan;

  /**
   * The rest.
   */
  drape: ILieTogetherDrapeDrape;

  /**
   * When the body has settled, seconds: the arm is on the partner by then.
   */
  settle: number;

  /**
   * The partner's name.
   */
  partner: string;
}
