import type { IAutoMovieMotionJointChannel } from "./IAutoMovieMotionJointChannel";

/** A prepared joint channel in film seconds. */
export interface IAutoMovieMotionJointTrack {
  /** Quantity returned by the reader. */
  readonly type: "joint";

  /** Destination channel. */
  readonly channel: IAutoMovieMotionJointChannel;

  /** First film second. */
  readonly start: number;

  /** Closing film second. */
  readonly end: number;

  /**
   * Sample by film second, holding the nearest endpoint outside the interval.
   *
   * @throws {RangeError} If the requested time is not finite.
   */
  readonly at: (time: number) => readonly [number, number, number];
}
