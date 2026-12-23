import type { IAutoMovieCoordinateReference } from "../term/IAutoMovieCoordinateReference";
import type { IAutoMovieQuantity } from "../term/IAutoMovieQuantity";

/**
 * A coordinate that goes further than it was asked, because a stated speed or the state
 * at the begin leads it past the value that it had to reach.
 */
export interface IAutoMovieStagingAssumedBeyond {
  /** The variant. */
  readonly type: "beyond";

  /** The coordinate. */
  readonly coordinate: IAutoMovieCoordinateReference;

  /** By how much it goes past that value, at the most. */
  readonly most: IAutoMovieQuantity;

  /** The second at which it is furthest. */
  readonly second: number;
}
