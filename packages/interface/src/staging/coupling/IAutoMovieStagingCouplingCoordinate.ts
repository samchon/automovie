import type { IAutoMovieCoordinateReference } from "../term/IAutoMovieCoordinateReference";

/** A coordinate of a body as a member of a tie. */
export interface IAutoMovieStagingCouplingCoordinate {
  /** The variant. */
  readonly type: "coordinate";

  /** The coordinate. */
  readonly coordinate: IAutoMovieCoordinateReference;
}
