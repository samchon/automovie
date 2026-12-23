import type { IAutoMovieCoordinateReference } from "../term/IAutoMovieCoordinateReference";
import type { IAutoMovieStagingScalar } from "../term/IAutoMovieStagingScalar";

/** A coordinate that changes at a stated rate, without a value at the end. */
export interface IAutoMovieStagingCourseRate {
  /** The variant. */
  readonly type: "rate";

  /** The coordinate. */
  readonly coordinate: IAutoMovieCoordinateReference;

  /** Its change per second, in its own unit. */
  readonly rate: IAutoMovieStagingScalar;
}
