import type { IAutoMovieMotionHumanTouchEffectorAxisDirection } from "./IAutoMovieMotionHumanTouchEffectorAxisDirection";
import type { IAutoMovieMotionHumanTouchEffectorWeightedDirection } from "./IAutoMovieMotionHumanTouchEffectorWeightedDirection";

/**
 * A tagged direction; a bare axis name and flat weights are its untagged
 * forms.
 */
export type IAutoMovieMotionHumanTouchEffectorDirectionChoice =
  | IAutoMovieMotionHumanTouchEffectorAxisDirection
  | IAutoMovieMotionHumanTouchEffectorWeightedDirection;
