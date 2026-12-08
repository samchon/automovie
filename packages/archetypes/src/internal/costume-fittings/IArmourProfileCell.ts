import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";

/**
 * One closed convex wall cell in model metres.
 */
export interface IArmourProfileCell {
  /**
   * Stable identity within the produced piece.
   */
  id: string;
  /**
   * Convex wall corners, model metres.
   */
  points: readonly IAutoMovieVector3[];
  /**
   * One already admitted immutable cell, reused only at rigidly equivalent
   * sectors.
   */
  prepared?: AutoMovieArchetypeConvexCell.ICell;
  /**
   * Proper rigid placement of a reused local cell; absent is identity.
   */
  rotation?: IAutoMovieQuaternion;
}
