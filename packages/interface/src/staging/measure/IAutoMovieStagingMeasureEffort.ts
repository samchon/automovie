import type { IAutoMovieCoordinateReference } from "../term/IAutoMovieCoordinateReference";

/**
 * Share of its strength that a coordinate needs, 1 at the limit.
 *
 * With contacts that leave the forces open, it is the least share by which all
 * coordinates of the body together can bear the motion. A coordinate without a
 * stated strength is undecided.
 */
export interface IAutoMovieStagingMeasureEffort {
  /** The variant. */
  readonly type: "effort";

  /** The coordinate. */
  readonly coordinate: IAutoMovieCoordinateReference;
}
