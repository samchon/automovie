import type { IAutoMovieMotionHumanHandAxisDirection } from "./IAutoMovieMotionHumanHandAxisDirection";
import type { IAutoMovieMotionHumanHandBetweenDirection } from "./IAutoMovieMotionHumanHandBetweenDirection";
import type { IAutoMovieMotionHumanHandExplicitDirection } from "./IAutoMovieMotionHumanHandExplicitDirection";

/**
 * A tagged direction; a bare axis name and saved untagged records are its
 * other authored forms.
 */
export type IAutoMovieMotionHumanHandDirectionSource =
  | IAutoMovieMotionHumanHandAxisDirection
  | IAutoMovieMotionHumanHandBetweenDirection
  | IAutoMovieMotionHumanHandExplicitDirection;
