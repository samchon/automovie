import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";

/** The `kind: "point"` variant of `IAutoMovieGeometrySelector`. */
export interface IAutoMovieGeometrySelectorPoint {
  /** Explicit world-space point. */
  kind: "point";

  /** Position in meters. */
  position: IAutoMovieVector3;
}
