import type { IAutoMovieCoordinateReference } from "../term/IAutoMovieCoordinateReference";

/**
 * A place within the range of a coordinate, in its unit: the least value plus
 * `share` of the way to the greatest one.
 */
export interface IAutoMovieNumberRange {
  /** The variant. */
  readonly type: "range";

  /** The coordinate. One without both limits is refused. */
  readonly coordinate: IAutoMovieCoordinateReference;

  /** 0 is the least value and 1 the greatest. */
  readonly share: number;
}
