import type { IAutoMovieMotionJointChannel } from "./IAutoMovieMotionJointChannel";

/** Endpoint pair in the channel’s declared units. */
export interface IAutoMovieMotionJointKeys {
  /** Quantity of both endpoints. */
  readonly type: "joint";

  /** Destination channel. */
  readonly channel: IAutoMovieMotionJointChannel;

  /** Value at the first instant. */
  readonly from: readonly [number, number, number];

  /** Value at the last instant. */
  readonly to: readonly [number, number, number];
}
