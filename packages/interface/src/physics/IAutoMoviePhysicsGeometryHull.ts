import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMoviePhysicalShapeHull } from "./IAutoMoviePhysicalShapeHull";

/** Physics builds the convex boundary once for this point set. */
export interface IAutoMoviePhysicsGeometryHull {
  /** Convex hull, optionally bounding an exact affine capsule. */
  readonly kind: "hull";

  /**
   * Noncoplanar surface points in the shape frame, in metres.
   *
   * @minItems 4
   */
  readonly points: readonly IAutoMovieVector3[];

  /** Exact solid for support and ray queries. Absent, the polytope is exact. */
  readonly affineCapsule?: IAutoMoviePhysicalShapeHull.IAffineCapsule;
}
