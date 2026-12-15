import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * One task point's current and asked places and its numerical bound.
 */
export interface IHumanArmTrajectoryLimitsRead {
  /** Zero-based index in the authored limits, absent for a skin distance. */
  index?: number;
  /**
   * The effector-carried point, world metres.
   */
  contact: IAutoMovieVector3;
  /**
   * The point's target on the site's asked frame, world metres.
   */
  point: IAutoMovieVector3;
  /**
   * Its current displacement, millimetres.
   */
  distance: number;
  /**
   * The law's bound less the solver's allowance, millimetres, never negative.
   */
  allowance: number;
}
