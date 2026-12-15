import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/**
 * A fixed point in the world or in the performer's own frame, with the way
 * its surface faces.
 */
export interface IAutoMovieMotionTargetPoint {
  /** Discriminator. */
  kind: "point";
  /**
   * The point: metres in "world" and "performer", statures of the performer
   * in "stature".
   */
  at: IAutoMovieVector3;
  /**
   * The frame the point is stated in: the world's, the performer's own in
   * metres, or the performer's own in statures.
   */
  frame: "world" | "performer" | "stature";
  /**
   * The outward direction of the surface at the point, in the same frame; any
   * non-zero vector. Faces the performer when absent.
   */
  normal?: IAutoMovieVector3;
}
