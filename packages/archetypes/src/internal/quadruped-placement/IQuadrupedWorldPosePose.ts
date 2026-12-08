import type {
  IAutoMovieQuaternion,
  IAutoMovieTransform,
} from "@automovie/interface";

/**
 * A displayed pose: the trunk's world frame and each other bone's rotation
 * relative to its parent.
 */
export interface IQuadrupedWorldPosePose {
  /**
   * The trunk's joint frame in the world, metres, unit scale.
   */
  root: IAutoMovieTransform;

  /**
   * Each non-trunk bone's rotation in its parent's frame, at its bone's place
   * in AutoMovieArchetypeQuadrupedSkeleton.BONES.
   */
  local: readonly (IAutoMovieQuaternion | undefined)[];
}
