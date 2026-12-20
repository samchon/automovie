import type { IAutoMovieMotionParameter } from "./IAutoMovieMotionParameter";

/** A named instant or duration on the selected clock. */
export interface IAutoMovieMotionSecondsParameter extends IAutoMovieMotionParameter.INumeric {
  readonly type: "seconds";
  readonly clock: "local" | "film" | "duration";
}
