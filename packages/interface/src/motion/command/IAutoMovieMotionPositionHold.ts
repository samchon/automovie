import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionPositionChannel } from "./IAutoMovieMotionPositionChannel";

/** One constant value in the channel’s declared units. */
export interface IAutoMovieMotionPositionHold {
  /** Quantity of this value. */
  readonly type: "position";

  /** Destination channel. */
  readonly channel: IAutoMovieMotionPositionChannel;

  /** Value held throughout the interval. */
  readonly value: IAutoMovieVector3;
}
