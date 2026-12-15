import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/** The `kind: "point"` variant of `IAutoMovieShotSpatialSelector`. */
export interface IAutoMovieShotSpatialSelectorPoint {
  /** One literal world-space point. */
  kind: "point";

  /** Exact point in meters. */
  position: IAutoMovieVector3;
}
