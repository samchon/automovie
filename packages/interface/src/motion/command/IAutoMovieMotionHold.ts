import type { IAutoMovieMotionConstant } from "./IAutoMovieMotionConstant";

/** Hold a constant quantity over one time window. */
export interface IAutoMovieMotionHold {
  /** Prepare a constant channel. */
  readonly type: "hold";

  /** Optional diagnostic label. Omission uses the command path. */
  readonly source?: string;

  /** Input naming the first film instant in seconds. */
  readonly start: string;

  /** Input naming the closing film instant in seconds. */
  readonly end: string;

  /** Value and channel for this interval. */
  readonly constant: IAutoMovieMotionConstant;
}
