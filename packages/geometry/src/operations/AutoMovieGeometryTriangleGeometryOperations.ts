import { closestPointOnTriangle as internalClosestPointOnTriangle } from "../internal/triangle-geometry/closestPointOnTriangle";

/** Shared triangle geometry operations. */
export namespace AutoMovieGeometryTriangleGeometryOperations {
  export const closestPointOnTriangle = internalClosestPointOnTriangle;
}
