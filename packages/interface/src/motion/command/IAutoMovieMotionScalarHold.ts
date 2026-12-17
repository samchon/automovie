import type { IAutoMovieMotionScalarChannel } from "./IAutoMovieMotionScalarChannel";

/** One constant value in the channel’s declared units. */
export interface IAutoMovieMotionScalarHold {
  /** Quantity of this value. */
  readonly type: "scalar";

  /** Destination channel. */
  readonly channel: IAutoMovieMotionScalarChannel;

  /** Value held throughout the interval. */
  readonly value: number;
}
