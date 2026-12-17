import type { IAutoMovieMotionScalarKeyPass } from "./IAutoMovieMotionScalarKeyPass";
import type { IAutoMovieMotionScalarKeyStop } from "./IAutoMovieMotionScalarKeyStop";
import type { IAutoMovieMotionScalarKeyVelocity } from "./IAutoMovieMotionScalarKeyVelocity";

/** A scalar curve key with a derived, zero or explicit tangent. */
export type IAutoMovieMotionScalarKey =
  | IAutoMovieMotionScalarKeyPass
  | IAutoMovieMotionScalarKeyStop
  | IAutoMovieMotionScalarKeyVelocity;
