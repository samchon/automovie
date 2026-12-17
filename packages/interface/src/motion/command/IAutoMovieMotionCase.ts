import type { IAutoMovieMotionCall } from "./IAutoMovieMotionCall";

/** An alternative selected by one exact label. */
export interface IAutoMovieMotionCase {
  /** Label in the declared selector domain. */
  readonly label: string;

  /** Only this branch runs when its label matches. */
  readonly call: IAutoMovieMotionCall;
}
