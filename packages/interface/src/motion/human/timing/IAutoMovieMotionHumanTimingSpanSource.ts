import type { IAutoMovieMotionHumanTimingExplicitSeconds } from "./IAutoMovieMotionHumanTimingExplicitSeconds";
import type { IAutoMovieMotionHumanTimingPause } from "./IAutoMovieMotionHumanTimingPause";
import type { IAutoMovieMotionHumanTimingScaledPause } from "./IAutoMovieMotionHumanTimingScaledPause";
import type { IAutoMovieMotionHumanTimingTravel } from "./IAutoMovieMotionHumanTimingTravel";

/**
 * A phase's length with its rung named by `type`: a named pause, a travel, a
 * scaled pause or explicit seconds.
 */
export type IAutoMovieMotionHumanTimingSpanSource =
  | IAutoMovieMotionHumanTimingPause
  | IAutoMovieMotionHumanTimingTravel
  | IAutoMovieMotionHumanTimingScaledPause
  | IAutoMovieMotionHumanTimingExplicitSeconds;
