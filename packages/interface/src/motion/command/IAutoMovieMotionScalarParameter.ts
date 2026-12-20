import type { IAutoMovieMotionParameter } from "./IAutoMovieMotionParameter";

/** A numeric input without a time coordinate. */
export interface IAutoMovieMotionScalarParameter extends IAutoMovieMotionParameter.INumeric {
  readonly type: "scalar";
}
