import type { IAutoMovieMotionKeys } from "./IAutoMovieMotionKeys";

/** Interpolate two endpoints on one oriented channel. */
export interface IAutoMovieMotionCurve {
  /** Prepare an interpolated channel. */
  readonly type: "curve";

  /** Authored command location. */
  readonly source: string;

  /** Input naming the first film instant in seconds. */
  readonly start: string;

  /** Input naming the closing film instant in seconds. */
  readonly end: string;

  /** Progress along the component path or shortest rotation arc. */
  readonly shape: "linear" | "minimumJerk";

  /** Values and channel for this interval. */
  readonly keys: IAutoMovieMotionKeys;
}
