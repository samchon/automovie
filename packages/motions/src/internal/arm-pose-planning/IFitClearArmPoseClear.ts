import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * A clear pose: the planner admits the goals.
 */
export interface IFitClearArmPoseClear {
  /**
   * The goals have a clear pose.
   */
  success: true;

  /**
   * The posture with the traced arms at the hold.
   */
  posture: IAutoMovieMotionHumanPosture;
}
