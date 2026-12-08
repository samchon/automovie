import type { IAutoMovieMotionHumanActionPlan } from "@automovie/interface";

/**
 * The posture dispatcher, airborne declarations and display source for one jump.
 */
export interface IPrepareJumpPostureConstruction {
  /**
   * Actual full-phase posture callback, before error location.
   */
  posture: IAutoMovieMotionHumanActionPlan["posture"];
  /**
   * Original requested flight and handed-back airborne callback.
   */
  declared: Pick<
    IAutoMovieMotionHumanActionPlan,
    "flight" | "airborne"
  >;
}
