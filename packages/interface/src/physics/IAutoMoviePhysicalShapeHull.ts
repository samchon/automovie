import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMoviePhysicalHullFaces } from "./IAutoMoviePhysicalHullFaces";
import type { IAutoMoviePhysicalShape } from "./IAutoMoviePhysicalShape";

/** A solid convex polytope: the convex hull of its points. */
export interface IAutoMoviePhysicalShapeHull
  extends IAutoMoviePhysicalShape.IBase {
  /** Solid convex polytope: the convex hull of its points. */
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
}
