import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMoviePhysicalHullFaces } from "./IAutoMoviePhysicalHullFaces";
import type { IAutoMoviePhysicalShape } from "./IAutoMoviePhysicalShape";

/** A convex solid with a polytope enclosing it. */
export interface IAutoMoviePhysicalShapeHull
  extends IAutoMoviePhysicalShape.IBase {
  /** Convex hull, optionally bounding an exact affine capsule. */
  kind: "hull";

  /**
   * At least four shape-local vertices, metres, not all in one plane; every
   * point is a vertex or lies on the hull's surface, never inside it.
   *
   * @minItems 4
   */
  points: IAutoMovieVector3[];

  /**
   * The convex hull of `points`, built when the shape is; a reader that finds
   * none computes it from the points.
   */
  hull?: IAutoMoviePhysicalHullFaces.IHull;

  /** Exact solid for support and ray queries. Absent, the polytope is exact. */
  readonly affineCapsule?: IAutoMoviePhysicalShapeHull.IAffineCapsule;
}

export namespace IAutoMoviePhysicalShapeHull {
  /**
   * The segment from a to b plus an axis-aligned ellipsoid, all in hull-local
   * metres. Transform a ray by the inverse axis scales without changing its
   * parameter. The convex hull of the accompanying points encloses this solid.
   */
  export interface IAffineCapsule {
    /** First endpoint of the segment. */
    readonly a: IAutoMovieVector3;
    /** Second endpoint. Equal endpoints give an ellipsoid. */
    readonly b: IAutoMovieVector3;
    /** Strictly positive semiaxes along the local X, Y and Z axes. */
    readonly radii: IAutoMovieVector3;
    /**
     * Upper bound in metres on how far the polytope's support exceeds the
     * exact solid's support in any unit direction.
     *
     * @minimum 0
     */
    readonly excess: number;
  }
}
