import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** A time in which a number differs between two motions by more than a tolerance. */
export interface IDifference {
  readonly interval: IAutoMovieMotionInterval;

  /** The greatest difference in size, with its sign. */
  readonly most: number;

  /** The second of it. */
  readonly worst: number;
}
