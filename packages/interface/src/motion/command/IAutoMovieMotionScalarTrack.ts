import type { IAutoMovieMotionScalarChannel } from "./IAutoMovieMotionScalarChannel";

/** A prepared scalar channel in film seconds. */
export interface IAutoMovieMotionScalarTrack {
  /** Quantity returned by the reader. */
  readonly type: "scalar";

  /** Destination channel. */
  readonly channel: IAutoMovieMotionScalarChannel;

  /** First film second. */
  readonly start: number;

  /** Closing film second. */
  readonly end: number;

  /**
   * Sample by film second, holding the nearest endpoint outside the interval.
   *
   * @throws {RangeError} If the requested time is not finite.
   */
  readonly at: (time: number) => number;
}
