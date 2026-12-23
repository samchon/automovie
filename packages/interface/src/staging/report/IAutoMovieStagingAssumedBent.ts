import type { IAutoMovieCoordinateReference } from "../term/IAutoMovieCoordinateReference";
import type { IAutoMovieQuantity } from "../term/IAutoMovieQuantity";

/**
 * A pose that was given up for another one, because it could not give a stated speed.
 *
 * Both numbers are what the poses can give. The speed that the motion has stands in
 * the answer of the statement. When that is less than `after`, the movement did not
 * give what its pose allows.
 */
export interface IAutoMovieStagingAssumedBent {
  /** The variant. */
  readonly type: "bent";

  /** Greatest speed along the stated direction in the first pose, metres per second. */
  readonly before: number;

  /** The same in the pose that was taken. */
  readonly after: number;

  /** The coordinate that differs most between the two poses. */
  readonly coordinate: IAutoMovieCoordinateReference;

  /** By how much it differs. */
  readonly most: IAutoMovieQuantity;
}
