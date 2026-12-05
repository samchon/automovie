
import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmPlanned,
} from "@automovie/interface";

/**
 * The leaned plan and the arms' span.
 */
export interface IOverheadLean {
  /**
   * The composed plan, leaned at the hips past the crown.
   */
  leaned: IAutoMovieMotionHumanActionPlan;

  /**
   * The arms' trajectory span.
   */
  span: IAutoMovieMotionHumanArmPlanned.ISpan;
}
