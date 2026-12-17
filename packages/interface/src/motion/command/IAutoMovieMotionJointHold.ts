import type { IAutoMovieMotionJointChannel } from "./IAutoMovieMotionJointChannel";

/** One constant value in the channel’s declared units. */
export interface IAutoMovieMotionJointHold {
  /** Quantity of this value. */
  readonly type: "joint";

  /** Destination channel. */
  readonly channel: IAutoMovieMotionJointChannel;

  /** Value held throughout the interval. */
  readonly value: readonly [number, number, number];
}
