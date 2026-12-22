import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * An interval of the point the body rests on, given at the root's height: where
 * the root would stand at rest over that pressure.
 */
export interface IPressureSpan {
  start: number;

  /** Later than `start`; the next span opens here. */
  end: number;

  /** The point at `start`; it moves evenly to `to`. */
  from: IAutoMovieVector3;

  /** The point at `end`. */
  to: IAutoMovieVector3;

  /** Whether no foot bears, so the root keeps its level velocity. */
  flight: boolean;
}
