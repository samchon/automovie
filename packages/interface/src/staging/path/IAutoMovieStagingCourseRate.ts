import type { IAutoMovieCoordinateReference } from "../term/IAutoMovieCoordinateReference";
import type { IAutoMovieStagingScalar } from "../term/IAutoMovieStagingScalar";

/**
 * A coordinate that changes at a stated rate, without a value at the end.
 *
 * With an even pace it goes over from the rate that is there to the stated one within
 * the ramp, and from that to rest before the end. With any other pace it has the stated
 * rate from the first second to the last, because there is no way to share out.
 */
export interface IAutoMovieStagingCourseRate {
  /** The variant. */
  readonly type: "rate";

  /** The coordinate. */
  readonly coordinate: IAutoMovieCoordinateReference;

  /** Its change per second, in its own unit. */
  readonly rate: IAutoMovieStagingScalar;
}
