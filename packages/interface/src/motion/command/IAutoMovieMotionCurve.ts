import type { IAutoMovieMotionKeys } from "./IAutoMovieMotionKeys";

/**
 * Interpolate two endpoints on one oriented channel.
 *
 * @todo Waits for the compiler to evaluate numeric expressions with units over
 *   declared parameters. Then those expressions replace this type.
 */
export interface IAutoMovieMotionCurve {
  /** Prepare an interpolated channel. */
  readonly type: "curve";

  /** Optional diagnostic label. Omission uses the command path. */
  readonly source?: string;

  /** Input naming the first film instant in seconds. */
  readonly start: string;

  /** Input naming the closing film instant in seconds. */
  readonly end: string;

  /** Progress along the component path or shortest rotation arc. */
  readonly shape: "linear" | "minimumJerk";

  /** Values and channel for this interval. */
  readonly keys: IAutoMovieMotionKeys;
}
