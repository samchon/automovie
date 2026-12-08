import type {
  IAutoMovieMotionHumanTouchDrink,
  IAutoMovieMotionHumanTouchEffector,
} from "@automovie/interface";

/**
 * A hand's tool: the effector its place is aimed with and, for a held vessel,
 * the drink its rim side was admitted with.
 */
export interface IGrasped {
  effector: IAutoMovieMotionHumanTouchEffector.IEffector;
  drink?: IAutoMovieMotionHumanTouchDrink.IDrink;
}
