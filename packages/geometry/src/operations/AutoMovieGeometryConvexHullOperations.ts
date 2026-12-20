import { buildPhysicalHullFaces as internalBuildPhysicalHullFaces } from "../internal/convex-hull/physical-hull/buildPhysicalHullFaces";
import { readPhysicalShapeHull as internalReadPhysicalShapeHull } from "../internal/convex-hull/physical-hull/readPhysicalShapeHull";

/** Shared convex hull operations. */
export namespace AutoMovieGeometryConvexHullOperations {
  export const buildPhysicalHullFaces = internalBuildPhysicalHullFaces;
  export const readPhysicalShapeHull = internalReadPhysicalShapeHull;
}
