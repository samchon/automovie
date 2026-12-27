/**
 * Shared convex hull operations.
 *
 * @module
 */
export type { IDeformedConvexHull } from "../internal/convex-hull/deformed-hull/IDeformedConvexHull";
export type { IDeformedConvexHullSdfInput } from "../internal/convex-hull/deformed-hull/IDeformedConvexHullSdfInput";
export type { IDeformedConvexHullSdfResult } from "../internal/convex-hull/deformed-hull/IDeformedConvexHullSdfResult";
export { evaluateDeformedConvexHullSdf } from "../internal/convex-hull/deformed-hull/evaluateDeformedConvexHullSdf";
export { furthestPointSample } from "../internal/convex-hull/deformed-hull/furthestPointSample";
export { buildPhysicalHullFaces } from "../internal/convex-hull/physical-hull/buildPhysicalHullFaces";
export { buildPhysicalHullPlanes } from "../internal/convex-hull/physical-hull/buildPhysicalHullPlanes";
export { readPhysicalShapeHull } from "../internal/convex-hull/physical-hull/readPhysicalShapeHull";
