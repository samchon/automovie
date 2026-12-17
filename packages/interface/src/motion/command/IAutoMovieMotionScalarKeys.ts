import type { IAutoMovieMotionScalarChannel } from "./IAutoMovieMotionScalarChannel";

/** Endpoint pair in the channel’s declared units. */
export interface IAutoMovieMotionScalarKeys {
  /** Quantity of both endpoints. */
  readonly type: "scalar";

  /** Destination channel. */
  readonly channel: IAutoMovieMotionScalarChannel;

  /** Value at the first instant. */
  readonly from: number;

  /** Value at the last instant. */
  readonly to: number;
}
