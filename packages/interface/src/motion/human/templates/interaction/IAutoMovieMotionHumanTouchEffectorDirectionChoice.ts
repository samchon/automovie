import type { IAutoMovieMotionHumanTouchEffectorAxisDirection } from "./IAutoMovieMotionHumanTouchEffectorAxisDirection";
import type { IAutoMovieMotionHumanTouchEffectorWeightedDirection } from "./IAutoMovieMotionHumanTouchEffectorWeightedDirection";

/**
 * A tagged direction; a bare axis name and flat weights are its untagged
 * forms.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export type IAutoMovieMotionHumanTouchEffectorDirectionChoice =
  | IAutoMovieMotionHumanTouchEffectorAxisDirection
  | IAutoMovieMotionHumanTouchEffectorWeightedDirection;
