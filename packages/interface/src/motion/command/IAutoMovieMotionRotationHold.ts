import type { IAutoMovieQuaternion } from "../../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieMotionRotationChannel } from "./IAutoMovieMotionRotationChannel";

/** One constant value in the channel’s declared units. */
export interface IAutoMovieMotionRotationHold {
  /** Quantity of this value. */
  readonly type: "rotation";

  /** Destination channel. */
  readonly channel: IAutoMovieMotionRotationChannel;

  /** Value held throughout the interval. */
  readonly value: IAutoMovieQuaternion;
}
