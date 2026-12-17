import type { IAutoMovieMotionScalarKeyBase } from "./IAutoMovieMotionScalarKeyBase";

/** A key at rest. */
export interface IAutoMovieMotionScalarKeyStop extends IAutoMovieMotionScalarKeyBase {
  /** Discriminant. */
  type: "stop";
}
