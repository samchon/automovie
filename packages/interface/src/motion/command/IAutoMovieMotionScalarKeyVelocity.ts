import type { IAutoMovieMotionScalarKeyBase } from "./IAutoMovieMotionScalarKeyBase";

/** A key with an explicit incoming and optionally outgoing tangent. */
export interface IAutoMovieMotionScalarKeyVelocity extends IAutoMovieMotionScalarKeyBase {
  /** Discriminant. */
  type: "velocity";

  /**
   * Incoming tangent in channel units per second, or degrees per second
   * for an angular channel. Also sets the outgoing tangent unless overridden
   * by `after`. Both adjacent segments must stay monotone.
   */
  velocity: number;

  /**
   * Outgoing tangent in the same units as `velocity`. An impact or release
   * can change the outgoing rate without changing the incoming rate.
   */
  after?: number;
}
