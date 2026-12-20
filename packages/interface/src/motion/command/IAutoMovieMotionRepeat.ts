import type { IAutoMovieMotionCall } from "./IAutoMovieMotionCall";
import type { IAutoMovieMotionOperand } from "./IAutoMovieMotionOperand";

/** Invoke a nested body in ascending iteration order. */
export interface IAutoMovieMotionRepeat {
  /** The operation to lower. */
  readonly type: "repeat";

  /** Optional diagnostic label. Omission uses the command path. */
  readonly source?: string;

  /** Positive integer iteration count. */
  readonly count: IAutoMovieMotionOperand;

  /** Child to execute for each iteration. */
  readonly body: IAutoMovieMotionCall;

  /**
   * Scalar parameter receiving the prior iteration's selected port.
   *
   * The first iteration uses the argument in body.bindings. A carried repeat
   * yields the last scalar. Without a carry, publish each iteration in order.
   */
  readonly carry?: string;
}
