import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** An interval without a jump, in even steps. */
export interface ISkinSteps extends IAutoMovieMotionInterval {
  /** Number of steps, at least 1. */
  readonly count: number;
}
