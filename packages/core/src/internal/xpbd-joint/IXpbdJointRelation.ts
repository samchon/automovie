import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A joint's relation before a move: its relative rotation and anchor gap.
 */
export interface IXpbdJointRelation {
  /**
   * The child's anchor frame relative to the parent's, normalised.
   */
  relative: IAutoMovieQuaternion;

  /**
   * The child's anchor less the parent's, world, metres.
   */
  gap: IAutoMovieVector3;
}
