import type { IAutoMovieGeometryResultDistance } from "./IAutoMovieGeometryResultDistance";
import type { IAutoMovieGeometryResultGround } from "./IAutoMovieGeometryResultGround";
import type { IAutoMovieGeometryResultMeasurement } from "./IAutoMovieGeometryResultMeasurement";

/**
 * Compact result of measuring the current compiled geometry through a
 * production query.
 */
export type IAutoMovieGeometryResult =
  | IAutoMovieGeometryResultDistance
  | IAutoMovieGeometryResultGround
  | IAutoMovieGeometryResultMeasurement;
