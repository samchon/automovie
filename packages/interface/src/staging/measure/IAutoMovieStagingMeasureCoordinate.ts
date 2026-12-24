import type { IAutoMovieCoordinateReference } from "../term/IAutoMovieCoordinateReference";

/** The value of a coordinate, in its own unit. */
export interface IAutoMovieStagingMeasureCoordinate {
  /** The variant. */
  readonly type: "coordinate";

  /** The coordinate. */
  readonly coordinate: IAutoMovieCoordinateReference;
}
