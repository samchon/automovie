import type { IDeformedConvexHull as internalIDeformedConvexHull } from "../internal/convex-hull/deformed-hull/IDeformedConvexHull";
import type { IDeformedConvexHullSdfInput as internalIDeformedConvexHullSdfInput } from "../internal/convex-hull/deformed-hull/IDeformedConvexHullSdfInput";
import type { IDeformedConvexHullSdfResult as internalIDeformedConvexHullSdfResult } from "../internal/convex-hull/deformed-hull/IDeformedConvexHullSdfResult";
import { evaluateDeformedConvexHullSdf as internalEvaluateDeformedConvexHullSdf } from "../internal/convex-hull/deformed-hull/evaluateDeformedConvexHullSdf";
import { furthestPointSample as internalFurthestPointSample } from "../internal/convex-hull/deformed-hull/furthestPointSample";
import { buildPhysicalHullFaces as internalBuildPhysicalHullFaces } from "../internal/convex-hull/physical-hull/buildPhysicalHullFaces";
import { readPhysicalShapeHull as internalReadPhysicalShapeHull } from "../internal/convex-hull/physical-hull/readPhysicalShapeHull";

/** Shared convex hull operations. */
export namespace AutoMovieGeometryConvexHullOperations {
  export const buildPhysicalHullFaces = internalBuildPhysicalHullFaces;
  export const readPhysicalShapeHull = internalReadPhysicalShapeHull;
  export type IDeformedConvexHull = internalIDeformedConvexHull;
  export type IDeformedConvexHullSdfInput = internalIDeformedConvexHullSdfInput;
  export type IDeformedConvexHullSdfResult = internalIDeformedConvexHullSdfResult;
  /** Evaluate signed distances to a deformed 3D convex hull without rerunning Quickhull. */
  export const evaluateDeformedConvexHullSdf = internalEvaluateDeformedConvexHullSdf;
  /** Deterministic furthest-point subsample of 3D points (tie-break by lowest index). */
  export const furthestPointSample = internalFurthestPointSample;
}
