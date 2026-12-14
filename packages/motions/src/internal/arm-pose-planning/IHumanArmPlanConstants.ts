import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/** Values that are invariant over a prepared arm plan. */
export interface IHumanArmPlanConstants {
  /** The stationary posture beneath the planned arms. */
  prefix?: IAutoMovieMotionHumanPosture;

  /** One unchanging goal on the stationary posture. */
  steady?: true;
}
