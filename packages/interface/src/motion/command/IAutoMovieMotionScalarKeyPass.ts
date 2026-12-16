import type { IAutoMovieMotionScalarKeyBase } from "./IAutoMovieMotionScalarKeyBase";

/** A pass-through key with a tangent derived from neighbouring values. */
export interface IAutoMovieMotionScalarKeyPass extends IAutoMovieMotionScalarKeyBase {
  /** Discriminant. */
  type: "pass";
}
