/**
 * Shared triangle geometry operations.
 *
 * @module
 */
export { needsExactSurfaceWeights } from "../internal/surface-tree/needsExactSurfaceWeights";
export { surfaceProjectionError } from "../internal/surface-tree/surfaceProjectionError";
export { withinSurfaceRadius } from "../internal/surface-tree/withinSurfaceRadius";
export type { IExactTriangleWitness } from "../internal/triangle-geometry/IExactTriangleWitness";
export { crossesTriangle } from "../internal/triangle-geometry/crossesTriangle";
export { hasTriangleArea } from "../internal/triangle-geometry/hasTriangleArea";
export { exactTriangleWitness } from "../internal/triangle-geometry/exactTriangleWitness";
export { writeTriangleProjection } from "../internal/triangle-geometry/writeTriangleProjection";
export { closestPointOnTriangle } from "../internal/triangle-geometry/closestPointOnTriangle";
export { projectTriangleGrid } from "../internal/triangle-geometry/projectTriangleGrid";
export { projectTrianglePoint } from "../internal/triangle-geometry/projectTrianglePoint";
