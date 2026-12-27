import type { IAutoMovieCoordinateReference } from "../term/IAutoMovieCoordinateReference";
import type { IAutoMovieStagingNumber } from "./IAutoMovieStagingNumber";

/**
 * A place within the range of a coordinate, in its unit: the least value plus
 * `share` of the way to the greatest one.
 */
export interface IAutoMovieNumberRange {
  /** The variant. */
  readonly type: "range";

  /**
   * The coordinate. For one without both limits the number has no value, and what states
   * it is left out, with a finding.
   */
  readonly coordinate: IAutoMovieCoordinateReference;

  /** 0 is the least value and 1 the greatest. */
  readonly share: IAutoMovieStagingNumber;
}
