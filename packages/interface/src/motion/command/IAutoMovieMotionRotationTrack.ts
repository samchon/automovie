import type { IAutoMovieQuaternion } from "../../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieMotionRotationChannel } from "./IAutoMovieMotionRotationChannel";

/** A prepared rotation channel in film seconds. */
export interface IAutoMovieMotionRotationTrack {
  /** Quantity returned by the reader. */
  readonly type: "rotation";

  /** Destination channel. */
  readonly channel: IAutoMovieMotionRotationChannel;

  /** First film second. */
  readonly start: number;

  /** Closing film second. */
  readonly end: number;

  /**
   * Sample by film second, holding the nearest endpoint outside the interval.
   *
   * @throws {RangeError} If the requested time is not finite.
   */
  readonly at: (time: number) => IAutoMovieQuaternion;
}
