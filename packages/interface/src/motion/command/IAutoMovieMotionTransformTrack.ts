import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieMotionTransformChannel } from "./IAutoMovieMotionTransformChannel";

/** A prepared transform channel in film seconds. */
export interface IAutoMovieMotionTransformTrack {
  /** Quantity returned by the reader. */
  readonly type: "transform";

  /** Destination channel. */
  readonly channel: IAutoMovieMotionTransformChannel;

  /** First film second. */
  readonly start: number;

  /** Closing film second. */
  readonly end: number;

  /**
   * Sample by film second, holding the nearest endpoint outside the interval.
   *
   * @throws {RangeError} If the requested time is not finite.
   */
  readonly at: (time: number) => IAutoMovieRigidTransform;
}
