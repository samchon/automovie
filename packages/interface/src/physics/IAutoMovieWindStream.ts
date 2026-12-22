import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * A local stream of air, such as that of a fan, a vent or an open door. It adds to the
 * wind around it, inside a cylinder along its own direction.
 */
export interface IAutoMovieWindStream {
  /** Centre of its mouth in world metres. */
  origin: IAutoMovieVector3;

  /** Its velocity on the axis, in world metres per second. */
  velocity: IAutoMovieVector3;

  /**
   * Metres that it reaches from its mouth.
   *
   * @exclusiveMinimum 0
   */
  length: number;

  /**
   * Its radius in metres.
   *
   * @exclusiveMinimum 0
   */
  radius: number;

  /**
   * Share of the radius and of the length over which it dies out at its edge.
   *
   * @exclusiveMinimum 0
   * @maximum 1
   */
  fade: number;
}
