import type { IAutoMovieQuaternion } from "../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/** The `kind: "rest"` variant of `Segment`. */
export interface IAutoMovieProjectileContinueSegmentRest {
  /** At rest. */
  kind: "rest";

  /**
   * Start on the original flight's launch clock, seconds; sample at or after
   * this instant.
   */
  start: number;

  /**
   * World rest point in metres, including authored embedding depth for a
   * stick; not attached to a moving struck body.
   */
  position: IAutoMovieVector3;

  /**
   * Held world attitude from contact; absent if the source flight has no
   * attitude. The continuation does not integrate rolling rotation.
   */
  rotation?: IAutoMovieQuaternion;
}
