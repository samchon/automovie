import type { IAutoMovieMotionConstant } from "./IAutoMovieMotionConstant";

/** Hold a constant quantity over one time window. */
export interface IAutoMovieMotionHold {
  /** Prepare a constant channel. */
  readonly type: "hold";

  /** Authored command location. */
  readonly source: string;

  /** Input naming the first film instant in seconds. */
  readonly start: string;

  /** Input naming the closing film instant in seconds. */
  readonly end: string;

  /** Value and channel for this interval. */
  readonly constant: IAutoMovieMotionConstant;
}
