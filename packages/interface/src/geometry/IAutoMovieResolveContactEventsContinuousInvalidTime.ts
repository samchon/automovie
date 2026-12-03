import type { IAutoMovieMotionInterval } from "../motion/IAutoMovieMotionInterval";

/** An invalid contact search window or terminal second. */
export interface IAutoMovieResolveContactEventsContinuousInvalidTime {
  readonly success: false;
  readonly type: "times";
  readonly axis: string;
  readonly value: IAutoMovieMotionInterval | number;
  readonly feasible: null;
  readonly fix: string;
}
