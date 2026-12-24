import type { IAutoMovieRigCoordinate } from "../../rig/IAutoMovieRigCoordinate";
import type { IAutoMovieQuantity } from "../term/IAutoMovieQuantity";

/**
 * A root or a coordinate that goes further than it was asked, because a stated speed or the state
 * at the begin leads it past the value that it had to reach.
 */
export interface IAutoMovieStagingAssumedBeyond {
  /** The variant. */
  readonly type: "beyond";

  /** Id of the body. */
  readonly body: string;

  /** The coordinate, or `null` for the root link. */
  readonly coordinate: IAutoMovieRigCoordinate | null;

  /**
   * By how much it goes past that value, at the most. For a root metres tell of its
   * place and degrees of its attitude.
   */
  readonly most: IAutoMovieQuantity;

  /** The second at which it is furthest. */
  readonly second: number;
}
