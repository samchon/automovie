import type { IAutoMovieMotionInterval, IAutoMovieQuantity } from "@automovie/interface";

/** A time in which something that is asked does not hold. */
export interface IFault {
  /** Seconds. */
  readonly interval: IAutoMovieMotionInterval;

  /** The second at which most is missing among those that were read. */
  readonly worst: number;

  /** What is missing there, above a greatest value and negative below a least one. */
  readonly remains: IAutoMovieQuantity;

  /** The same as a count of tolerances, so that lengths and turns can be compared. */
  readonly weight: number;
}
