import { normalizeSurfaceFrame as internalNormalizeSurfaceFrame } from "../internal/surface-placement/normalizeSurfaceFrame";
import { placeSurfaceFrame as internalPlaceSurfaceFrame } from "../internal/surface-placement/placeSurfaceFrame";
import { prepareSurfaceFrame as internalPrepareSurfaceFrame } from "../internal/surface-placement/prepareSurfaceFrame";

/** Shared surface placement operations. */
export namespace AutoMovieGeometrySurfacePlacementOperations {
  export const normalizeSurfaceFrame = internalNormalizeSurfaceFrame;
  /**
   * Place prepared rigid points in a destination metre frame.
   *
   * Supply all finite offsets in original order. The normalized heading
   * and plane normal determine the basis, and the target origin provides the
   * centroid. Retain the distances and return newly owned points. An
   * invalid basis or unrepresentable placement raises an error. The result
   * supplies rigid points for the caller's separate support and reach checks.
   */
  export const placeSurfaceFrame = internalPlaceSurfaceFrame;

  /**
   * Prepare three or more finite metre points for rigid placement. Their
   * centroid is the origin and point 0 to point 1, laid into the plane, is
   * forward. Three noncollinear points give their own plane, more give the plane
   * with the least squared distance to them; points that spread over no single
   * plane refuse. The normal faces the side from which the order runs counter
   * clockwise. Optional referenceNormal chooses its sign instead, and is
   * required when the order encloses no area; a zero or exactly perpendicular
   * reference refuses. It does not tilt the plane. The result owns its coordinates
   * independently of subsequent input edits. Inputs whose differences or
   * coordinates overflow refuse; near-collinearity remains a binary64
   * conditioning limit.
   */
  export const prepareSurfaceFrame = internalPrepareSurfaceFrame;
}
