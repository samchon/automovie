import type {
  IAutoMovieOpeningProfile,
  IAutoMoviePolygonBounds,
  IAutoMovieVector2,
} from "@automovie/interface";

import { planarRounding as planarRoundingOwner } from "../internal/planar-area/planarRounding";
import { outlineCentroid as outlineCentroidOwner } from "../internal/planar-outline/outlineCentroid";
import { outlineHull as outlineHullOwner } from "../internal/planar-outline/outlineHull";
import { placeInRing as placeInRingOwner } from "../internal/planar-outline/placeInRing";
import { planarSide as planarSideOwner } from "../internal/planar-outline/planarSide";
import { pointOnSegment as pointOnSegmentOwner } from "../internal/planar-outline/pointOnSegment";
import { polygonBounds as polygonBoundsOwner } from "../internal/planar-outline/polygonBounds";
import { polygonInside as polygonInsideOwner } from "../internal/planar-outline/polygonInside";
import { polygonIsSimple as polygonIsSimpleOwner } from "../internal/planar-outline/polygonIsSimple";
import { polygonShortestEdge as polygonShortestEdgeOwner } from "../internal/planar-outline/polygonShortestEdge";
import { polygonsOverlap as polygonsOverlapOwner } from "../internal/planar-outline/polygonsOverlap";
import { segmentsMeet as segmentsMeetOwner } from "../internal/planar-outline/segmentsMeet";

/** Public operations for Auto Movie Engine Planar Geometry. */
export namespace AutoMovieGeometryPlanarGeometry {
  /**
   * Find the area-weighted centroid of a simple closed outline.
   *
   * Either winding is accepted. Without area use the vertex mean.
   * An empty outline yields `NaN` coordinates.
   */
  export function outlineCentroid(
    outline: readonly IAutoMovieVector2[],
  ): IAutoMovieVector2 {
    return outlineCentroidOwner(outline);
  }

  /**
   * Enclose an arced outline with a conservative straight ring.
   *
   * Positive bulges lean left. Outward arcs up to a half turn add rectangle
   * corners, and inward arcs retain their chords. Zero-area rings can expand,
   * including two-arc circles.
   *
   * The result can be nonconvex and overstate extents. Use an admitted profile
   * with distinct consecutive corners and bulge magnitudes at most one.
   *
   * @param profile Opening outline and optional per-edge bulges.
   * @returns The bounding straight ring, in outline order.
   */
  export function outlineHull(
    profile: IAutoMovieOpeningProfile,
  ): IAutoMovieVector2[] {
    return outlineHullOwner(profile);
  }

  /**
   * Bound the rounding of plan points that came through nested frames.
   *
   * Two points no farther apart are one place. The bound follows the largest
   * coordinate, so it fits an outline of any size and place.
   *
   * @param points Points in one planar frame.
   * @returns The bound, in the unit of the coordinates.
   */
  export function planarRounding(
    points: readonly IAutoMovieVector2[],
  ): number {
    return planarRoundingOwner(points, "x", "y");
  }

  /**
   * Classify a point left, right, or on a directed line as `1`, `-1`, or `0`.
   *
   * A degenerate line puts every point on it.
   *
   * @param from Start of the directed line, in the caller's planar frame.
   * @param to End of the directed line, in the same frame.
   * @param point Point to classify, in the same frame.
   * @param rounding How far each coordinate may be off, such as {@link planarRounding}. By
   *   default the coordinates count as they are, and the answer is exact.
   * @returns `1`, `-1` or `0` as described above.
   */
  export function planarSide(
    from: IAutoMovieVector2,
    to: IAutoMovieVector2,
    point: IAutoMovieVector2,
    rounding?: number,
  ): -1 | 0 | 1 {
    return planarSideOwner(from, to, point, rounding);
  }

  /**
   * Place a point against a closed ring: `1` inside, `0` on the ring, `-1` outside.
   *
   * Either winding is accepted, a ring that crosses itself counts by the even-odd rule, and
   * an empty ring contains nothing.
   *
   * @param point Point to place, in the ring's planar frame.
   * @param ring Closed ring of corners, the last joined back to the first.
   * @param rounding How far each coordinate may be off, such as {@link planarRounding}. By
   *   default the coordinates count as they are, and the answer is exact.
   * @returns `1`, `0` or `-1` as described above.
   */
  export function placeInRing(
    point: IAutoMovieVector2,
    ring: readonly IAutoMovieVector2[],
    rounding?: number,
  ): -1 | 0 | 1 {
    return placeInRingOwner(point, ring, rounding);
  }

  /**
   * Test membership in a closed segment, including its endpoints.
   *
   * @param point Point to test, in the caller's planar frame.
   * @param from One endpoint of the segment, in the same frame.
   * @param to The other endpoint, in the same frame.
   * @param rounding How far each coordinate may be off, such as {@link planarRounding}. By
   *   default the coordinates count as they are, and the answer is exact.
   * @returns True when the point is on the segment.
   */
  export function pointOnSegment(
    point: IAutoMovieVector2,
    from: IAutoMovieVector2,
    to: IAutoMovieVector2,
    rounding?: number,
  ): boolean {
    return pointOnSegmentOwner(point, from, to, rounding);
  }

  /**
   * Find the componentwise bounds in the polygon's frame.
   *
   * An empty ring retains infinite extrema. `NaN` coordinates are skipped.
   *
   * @param polygon Points of the ring, in any order.
   * @returns The lower and upper corners of the bounding box.
   */
  export function polygonBounds(
    polygon: readonly IAutoMovieVector2[],
  ): IAutoMoviePolygonBounds.IResult {
    return polygonBoundsOwner(polygon);
  }

  /**
   * Test whether one simple ring stays within another in the same frame.
   *
   * Boundary contact is allowed. Check intervening intervals where an inner
   * edge meets outer vertices, so exits from a concave ring are detected.
   *
   * @param inner Ring that must stay inside, such as an opening's void hull.
   * @param outer Ring that must contain it, such as the host face outline.
   * @returns True when `inner` stays within `outer` by the rule above.
   */
  export function polygonInside(
    inner: readonly IAutoMovieVector2[],
    outer: readonly IAutoMovieVector2[],
  ): boolean {
    return polygonInsideOwner(inner, outer);
  }

  /**
   * Test whether nonadjacent edges of a closed ring stay disjoint.
   *
   * Vertex contact counts within the {@link planarRounding} of the ring. Check
   * point count, adjacent-edge degeneracy and area separately.
   *
   * @param polygon Closed ring of corners, the last joined back to the first.
   * @returns True when no two non-adjacent edges share a point.
   */
  export function polygonIsSimple(
    polygon: readonly IAutoMovieVector2[],
  ): boolean {
    return polygonIsSimpleOwner(polygon);
  }

  /**
   * Measure the shortest Euclidean edge, including the closing edge.
   *
   * Empty rings return `Infinity` . A finite single vertex or repeated
   * consecutive vertices gives zero.
   *
   * @param polygon Closed ring of corners, the last joined back to the first.
   * @returns The minimum edge length, or `Infinity` for an empty ring.
   */
  export function polygonShortestEdge(
    polygon: readonly IAutoMovieVector2[],
  ): number {
    return polygonShortestEdgeOwner(polygon);
  }

  /**
   * Test whether two simple, nonempty rings share any point.
   *
   * Both rings use the same frame. Contact and containment count, but for the
   * {@link planarRounding} of the corners.
   *
   * @param left One closed ring.
   * @param right The other closed ring, in the same frame.
   * @returns True when the closed regions share any point.
   */
  export function polygonsOverlap(
    left: readonly IAutoMovieVector2[],
    right: readonly IAutoMovieVector2[],
  ): boolean {
    return polygonsOverlapOwner(left, right);
  }

  /**
   * Tell how two closed segments meet.
   *
   * @param a First endpoint of the first segment, in the caller's planar frame.
   * @param b Second endpoint of the first segment.
   * @param c First endpoint of the second segment.
   * @param d Second endpoint of the second segment.
   * @param rounding How far each coordinate may be off, such as {@link planarRounding}. By
   *   default the coordinates count as they are, and the answer is exact.
   * @returns `cross` where they pass each other inside both, `touch` where an end of one lies
   *   on the other, a shared stretch included, and `null` where they stay apart.
   */
  export function segmentsMeet(
    a: IAutoMovieVector2,
    b: IAutoMovieVector2,
    c: IAutoMovieVector2,
    d: IAutoMovieVector2,
    rounding?: number,
  ): "cross" | "touch" | null {
    return segmentsMeetOwner(a, b, c, d, rounding);
  }
}
