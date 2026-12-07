import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * One key frame and the loop point it pivots on into the next.
 */
export interface IKey {
  /**
   * The loop's world frame.
   */
  frame: IAutoMovieRigidTransform;

  /**
   * The loop point, in its own frame, the segment from this key pivots on.
   */
  pivot: IAutoMovieVector3;
}
