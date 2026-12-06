import type { IAutoMovieMotionHumanTouchEffector, IAutoMovieMotionHumanTouchDrink } from "@automovie/interface";

/**
 * The side found and its drink.
 */
export interface IVessel {
  /**
   * The effector of the admitted side.
   */
  effector: IAutoMovieMotionHumanTouchEffector.IEffector;

  /**
   * The facing, lean, tilt and elbow hint its arm was admitted with.
   */
  drink: IAutoMovieMotionHumanTouchDrink.IDrink;
}
