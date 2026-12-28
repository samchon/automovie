import type { IAutoMovieNumberSum } from "../number/IAutoMovieNumberSum";
import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";
import type { IAutoMovieCoordinateReference } from "../term/IAutoMovieCoordinateReference";

/** A coordinate, changed by the law times a factor. */
export interface IAutoMovieStagingAdditionCoordinate {
  /** The variant. */
  readonly type: "coordinate";

  /** The coordinate. */
  readonly coordinate: IAutoMovieCoordinateReference;

  /** Units of the coordinate at a law of 1. */
  readonly factor: IAutoMovieStagingNumber;

  /** Seconds by which it follows the law. Absent, 0. */
  readonly delay?: number | IAutoMovieNumberSum;
}
