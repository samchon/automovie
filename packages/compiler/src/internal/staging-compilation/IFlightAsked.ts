import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** A time in which a body flies, between two moments. */
export interface IFlightAsked {
  /** Number of the body. */
  readonly body: number;

  /** Number of the phase with which it begins. */
  readonly phase: number;

  /** Number of the moment at which nothing holds the body any more. */
  readonly from: number;

  /** Number of the moment at which something does again, or at which it ends. */
  readonly to: number;

  /** Seconds of both. */
  readonly interval: IAutoMovieMotionInterval;
}
