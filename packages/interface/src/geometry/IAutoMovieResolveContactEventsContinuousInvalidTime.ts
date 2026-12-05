import type { IAutoMovieMotionInterval } from "../motion/IAutoMovieMotionInterval";

/** An invalid contact search window or terminal second. */
export interface IAutoMovieResolveContactEventsContinuousInvalidTime {
  /** Marks a refused search. */
  readonly success: false;

  /** Discriminates an invalid time. */
  readonly type: "times";

  /** The input path that holds the invalid time. */
  readonly axis: string;

  /** The refused window or second. */
  readonly value: IAutoMovieMotionInterval | number;

  /** No feasible value is offered. */
  readonly feasible: null;

  /** How to correct the input. */
  readonly fix: string;
}
