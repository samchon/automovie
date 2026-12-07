import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * A step window of the base.
 */
export interface IWindow {
  /**
   * Its first second.
   */
  start: number;

  /**
   * The second it ends at, outside it.
   */
  end: number;

  /**
   * Its walk.
   */
  plan: IAutoMovieMotionHumanActionPlan;

  /**
   * The stance it reaches.
   */
  to: number;

  /**
   * The posture that stance stands in once the walk has ended.
   */
  stood: IAutoMovieMotionHumanPosture;
}
