import { placeSurfaceFrame as internalPlaceSurfaceFrame } from "../internal/surface-placement/placeSurfaceFrame";
import { prepareSurfaceFrame as internalPrepareSurfaceFrame } from "../internal/surface-placement/prepareSurfaceFrame";
import { normalizeSurfaceFrame as internalNormalizeSurfaceFrame } from "../internal/surface-placement/normalizeSurfaceFrame";

/** Shared surface placement operations. */
export namespace AutoMovieGeometrySurfacePlacementOperations {
  export const normalizeSurfaceFrame = internalNormalizeSurfaceFrame;
  /**
   * Place a prepared rigid triangle in a destination metre frame.
   *
   * Supply all three finite offsets in original order. The normalized heading
   * and plane normal determine the basis, and the target origin provides the
   * centroid. Retain the triangle size and return three newly owned points. A
   * invalid basis or unrepresentable placement raises an error. The result
   * supplies rigid points for the caller's separate support and reach checks.
   */
  export const placeSurfaceFrame = internalPlaceSurfaceFrame;

  /**
   * Prepare exactly three finite, noncollinear metre points for rigid
   * placement. Their centroid is the origin, point 0 to point 1 is forward, and
   * the ordered edge cross product supplies the normal. Optional
   * referenceNormal chooses its sign; a zero or exactly perpendicular reference
   * refuses. It does not tilt the triangle. The result owns its coordinates
   * independently of subsequent input edits. Inputs whose differences or
   * coordinates overflow refuse; near-collinearity remains a binary64
   * conditioning limit.
   */
  export const prepareSurfaceFrame = internalPrepareSurfaceFrame;
}
