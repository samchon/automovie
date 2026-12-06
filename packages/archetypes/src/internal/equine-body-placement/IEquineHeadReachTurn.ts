import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * Rotation deltas, in model space, to pre-multiply the neck's and head's
 * current rotations by.
 */
export interface IEquineHeadReachTurn {
  /**
   * The neck bar's delta, about the neck's root.
   */
  neck: IAutoMovieQuaternion;

  /**
   * The head bar's delta, about the moved poll.
   */
  head: IAutoMovieQuaternion;
}
