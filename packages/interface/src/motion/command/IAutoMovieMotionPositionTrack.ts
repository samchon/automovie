import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionPositionChannel } from "./IAutoMovieMotionPositionChannel";

/** A prepared position channel in film seconds. */
export interface IAutoMovieMotionPositionTrack {
  /** Quantity returned by the reader. */
  readonly type: "position";

  /** Destination channel. */
  readonly channel: IAutoMovieMotionPositionChannel;

  /** First film second. */
  readonly start: number;

  /** Closing film second. */
  readonly end: number;

  /**
   * Sample by film second, holding the nearest endpoint outside the interval.
   *
   * @throws {RangeError} If the requested time is not finite.
   */
  readonly at: (time: number) => IAutoMovieVector3;
}
