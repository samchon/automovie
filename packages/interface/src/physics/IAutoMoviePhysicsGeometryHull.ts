import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/** Physics builds the convex boundary once for this point set. */
export interface IAutoMoviePhysicsGeometryHull {
  /** Convex polytope. */
  readonly kind: "hull";

  /**
   * Noncoplanar surface points in the shape frame, in metres.
   *
   * @minItems 4
   */
  readonly points: readonly IAutoMovieVector3[];
}
