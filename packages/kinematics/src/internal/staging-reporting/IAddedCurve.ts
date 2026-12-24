import type { IAutoMovieMotionInterval, IAutoMovieStagedCurve } from "@automovie/interface";

/** One coordinate with one addition on it, over one part of its movement. */
export interface IAddedCurve {
  /** Number of the addition. */
  readonly addition: number;

  readonly body: number;
  readonly coordinate: number;
  readonly interval: IAutoMovieMotionInterval;

  /** The movement before the corrections with this addition laid over it once more. */
  readonly curve: IAutoMovieStagedCurve;
}
