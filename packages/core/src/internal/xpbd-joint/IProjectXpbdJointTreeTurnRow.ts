import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A row on the relative turn: `n . (dtheta_c - dtheta_p) = value`.
 */
export interface IProjectXpbdJointTreeTurnRow {
  /**
   * Its direction `n`, in the parent's anchor frame.
   */
  local: IAutoMovieVector3;

  /**
   * The turn it asks, radians.
   */
  value: number;
}
