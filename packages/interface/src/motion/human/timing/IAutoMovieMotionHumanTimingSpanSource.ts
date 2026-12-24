import type { IAutoMovieMotionHumanTimingExplicitSeconds } from "./IAutoMovieMotionHumanTimingExplicitSeconds";
import type { IAutoMovieMotionHumanTimingPause } from "./IAutoMovieMotionHumanTimingPause";
import type { IAutoMovieMotionHumanTimingScaledPause } from "./IAutoMovieMotionHumanTimingScaledPause";
import type { IAutoMovieMotionHumanTimingTravel } from "./IAutoMovieMotionHumanTimingTravel";

/**
 * A phase's length with its rung named by `type`: a named pause, a travel, a
 * scaled pause or explicit seconds.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export type IAutoMovieMotionHumanTimingSpanSource =
  | IAutoMovieMotionHumanTimingPause
  | IAutoMovieMotionHumanTimingTravel
  | IAutoMovieMotionHumanTimingScaledPause
  | IAutoMovieMotionHumanTimingExplicitSeconds;
