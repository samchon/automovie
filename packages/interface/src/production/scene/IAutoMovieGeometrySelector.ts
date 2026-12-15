import type { IAutoMovieGeometrySelectorActor } from "../subject/IAutoMovieGeometrySelectorActor";
import type { IAutoMovieGeometrySelectorLandmark } from "./IAutoMovieGeometrySelectorLandmark";
import type { IAutoMovieGeometrySelectorPoint } from "./IAutoMovieGeometrySelectorPoint";

/**
 * A world point, compiled actor root or bone, or named world landmark used by
 * geometry queries.
 */
export type IAutoMovieGeometrySelector =
  | IAutoMovieGeometrySelectorPoint
  | IAutoMovieGeometrySelectorActor
  | IAutoMovieGeometrySelectorLandmark;
