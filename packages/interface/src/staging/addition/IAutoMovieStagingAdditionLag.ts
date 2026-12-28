import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";
import type { IAutoMovieCoordinateReference } from "../term/IAutoMovieCoordinateReference";

/**
 * The difference between a coordinate's past value and its present one, so that
 * the target trails behind another one.
 */
export interface IAutoMovieStagingAdditionLag {
  /** The variant. */
  readonly type: "lag";

  /** The coordinate that is ahead. */
  readonly of: IAutoMovieCoordinateReference;

  /**
   * Seconds behind.
   *
   * @minimum 0
   */
  readonly delay: IAutoMovieStagingNumber;
}
