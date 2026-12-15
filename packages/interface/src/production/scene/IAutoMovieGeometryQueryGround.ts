import type { IAutoMovieGeometryQuery } from "./IAutoMovieGeometryQuery";

/** The `query: "ground"` variant of `IAutoMovieGeometryQuery`. */
export interface IAutoMovieGeometryQueryGround {
  /** World-ground query. */
  query: "ground";

  /** Horizontal world point. */
  point: IAutoMovieGeometryQuery.IGroundPoint;
}
