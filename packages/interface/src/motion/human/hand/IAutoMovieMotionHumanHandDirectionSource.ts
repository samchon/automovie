import type { IAutoMovieMotionHumanHandAxisDirection } from "./IAutoMovieMotionHumanHandAxisDirection";
import type { IAutoMovieMotionHumanHandBetweenDirection } from "./IAutoMovieMotionHumanHandBetweenDirection";
import type { IAutoMovieMotionHumanHandExplicitDirection } from "./IAutoMovieMotionHumanHandExplicitDirection";

/**
 * A tagged direction; a bare axis name is its short form.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export type IAutoMovieMotionHumanHandDirectionSource =
  | IAutoMovieMotionHumanHandAxisDirection
  | IAutoMovieMotionHumanHandBetweenDirection
  | IAutoMovieMotionHumanHandExplicitDirection;
