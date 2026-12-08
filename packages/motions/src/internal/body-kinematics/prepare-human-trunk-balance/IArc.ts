import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A tilted mass centre is a fixed point plus cos and sin terms of the lumbar
 * angle.
 */
export interface IArc {
  /**
   * The portion of the centre invariant under rotation, world metres.
   */
  fixed: IAutoMovieVector3;
  /**
   * The radial term of the impact of the rotated subtree on the total mass
   * centre.
   */
  radial: IAutoMovieVector3;
  /**
   * The perpendicular term in the direction of a positive clinical turn.
   */
  tangent: IAutoMovieVector3;
}
