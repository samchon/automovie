import type {
  IAutoMovieOpeningProfile,
  IAutoMoviePlanarPoint,
  IAutoMoviePolygonBounds,
} from "@automovie/interface";

import { outlineCentroid as outlineCentroidOwner } from "../internal/planar-outline/outlineCentroid";
import { outlineHull as outlineHullOwner } from "../internal/planar-outline/outlineHull";
import { planarRounding as planarRoundingOwner } from "../internal/planar-area/planarRounding";
import { planarSide as planarSideOwner } from "../internal/planar-outline/planarSide";
import { pointInPolygon as pointInPolygonOwner } from "../internal/planar-outline/pointInPolygon";
import { pointOnSegment as pointOnSegmentOwner } from "../internal/planar-outline/pointOnSegment";
import { polygonBounds as polygonBoundsOwner } from "../internal/planar-outline/polygonBounds";
import { polygonInside as polygonInsideOwner } from "../internal/planar-outline/polygonInside";
import { polygonIsSimple as polygonIsSimpleOwner } from "../internal/planar-outline/polygonIsSimple";
import { polygonShortestEdge as polygonShortestEdgeOwner } from "../internal/planar-outline/polygonShortestEdge";
import { polygonsOverlap as polygonsOverlapOwner } from "../internal/planar-outline/polygonsOverlap";
import { segmentsCross as segmentsCrossOwner } from "../internal/planar-outline/segmentsCross";
import { segmentsTouch as segmentsTouchOwner } from "../internal/planar-outline/segmentsTouch";

/** Public operations for Auto Movie Engine Planar Geometry. */
export namespace AutoMovieGeometryPlanarGeometry {
  /**
   * Find the area-weighted centroid of a simple closed outline.
   *
   * Either winding is accepted. Without area use the vertex mean.
   * An empty outline yields `NaN` coordinates.
   */
  export function outlineCentroid(
    outline: readonly IAutoMoviePlanarPoint[],
  ): IAutoMoviePlanarPoint {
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
  ): IAutoMoviePlanarPoint[] {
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
    points: readonly IAutoMoviePlanarPoint[],
  ): number {
    return planarRoundingOwner(points, "x", "y");
  }

  /**
   * Classify a point left, right, or on a directed line as `1`, `-1`, or `0`.
   *
   * A point is on the line when only the {@link planarRounding} of the three
   * points parts them. A degenerate line puts every point on it.
   *
   * @param from Start of the directed line, in the caller's planar frame.
   * @param to End of the directed line, in the same frame.
   * @param point Point to classify, in the same frame.
   * @returns `1`, `-1` or `0` as described above.
   */
  export function planarSide(
    from: IAutoMoviePlanarPoint,
    to: IAutoMoviePlanarPoint,
    point: IAutoMoviePlanarPoint,
  ): -1 | 0 | 1 {
    return planarSideOwner(from, to, point);
  }

  /**
   * Test containment in a simple polygon, including its boundary.
   *
   * Either winding is accepted and an empty ring contains nothing. Edge and
   * vertex contact use {@link pointOnSegment} 's tolerance.
   *
   * @param point Point to classify, in the polygon's planar frame.
   * @param polygon Closed ring of corners, the last joined back to the first.
   * @returns True when the point is inside or on the boundary.
   */
  export function pointInPolygon(
    point: IAutoMoviePlanarPoint,
    polygon: readonly IAutoMoviePlanarPoint[],
  ): boolean {
    return pointInPolygonOwner(point, polygon);
  }

  /**
   * Test membership in a closed segment, including its endpoints.
   *
   * Require collinearity by {@link planarSide} and a point within the
   * segment's axis-aligned box expanded by twice their
   * {@link planarRounding}. A zero-length segment uses the same slack.
   *
   * @param point Point to test, in the caller's planar frame.
   * @param from One endpoint of the segment, in the same frame.
   * @param to The other endpoint, in the same frame.
   * @returns True when the point is on the segment within the stated tolerance.
   */
  export function pointOnSegment(
    point: IAutoMoviePlanarPoint,
    from: IAutoMoviePlanarPoint,
    to: IAutoMoviePlanarPoint,
  ): boolean {
    return pointOnSegmentOwner(point, from, to);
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
    polygon: readonly IAutoMoviePlanarPoint[],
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
    inner: readonly IAutoMoviePlanarPoint[],
    outer: readonly IAutoMoviePlanarPoint[],
  ): boolean {
    return polygonInsideOwner(inner, outer);
  }

  /**
   * Test whether nonadjacent edges of a closed ring stay disjoint.
   *
   * Vertex contact counts within {@link segmentsTouch} 's tolerance. Check
   * point count, adjacent-edge degeneracy and area separately.
   *
   * @param polygon Closed ring of corners, the last joined back to the first.
   * @returns True when no two non-adjacent edges share a point.
   */
  export function polygonIsSimple(
    polygon: readonly IAutoMoviePlanarPoint[],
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
    polygon: readonly IAutoMoviePlanarPoint[],
  ): number {
    return polygonShortestEdgeOwner(polygon);
  }

  /**
   * Test whether two simple, nonempty rings share any point.
   *
   * Both rings use the same frame. Contact and containment count, using
   * {@link segmentsTouch} and {@link pointInPolygon} tolerances.
   *
   * @param left One closed ring.
   * @param right The other closed ring, in the same frame.
   * @returns True when the closed regions share any point.
   */
  export function polygonsOverlap(
    left: readonly IAutoMoviePlanarPoint[],
    right: readonly IAutoMoviePlanarPoint[],
  ): boolean {
    return polygonsOverlapOwner(left, right);
  }

  /**
   * Test whether the two segments cross in both interiors.
   *
   * Endpoints within {@link planarSide}'s tolerance are excluded. Use
   * {@link segmentsTouch} for endpoint or collinear contact.
   *
   * @param a First endpoint of the first segment, in the caller's planar frame.
   * @param b Second endpoint of the first segment.
   * @param c First endpoint of the second segment.
   * @param d Second endpoint of the second segment.
   * @returns True only for a proper crossing.
   */
  export function segmentsCross(
    a: IAutoMoviePlanarPoint,
    b: IAutoMoviePlanarPoint,
    c: IAutoMoviePlanarPoint,
    d: IAutoMoviePlanarPoint,
  ): boolean {
    return segmentsCrossOwner(a, b, c, d);
  }

  /**
   * Test whether two closed segments share a point.
   *
   * Proper crossings, endpoints and collinear overlap count within
   * {@link pointOnSegment}'s tolerance.
   *
   * @param a First endpoint of the first segment, in the caller's planar frame.
   * @param b Second endpoint of the first segment.
   * @param c First endpoint of the second segment.
   * @param d Second endpoint of the second segment.
   * @returns True when the closed segments share a point within tolerance.
   */
  export function segmentsTouch(
    a: IAutoMoviePlanarPoint,
    b: IAutoMoviePlanarPoint,
    c: IAutoMoviePlanarPoint,
    d: IAutoMoviePlanarPoint,
  ): boolean {
    return segmentsTouchOwner(a, b, c, d);
  }
}
