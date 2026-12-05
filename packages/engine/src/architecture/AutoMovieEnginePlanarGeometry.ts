import {
  type IAutoMovieOpeningProfile,
  type IAutoMoviePlanarPoint,
  type IAutoMoviePolygonBounds,
} from "@automovie/interface";

import { AutoMovieEngineGeometry } from "../geometry/AutoMovieEngineGeometry";
import { AutoMovieEnginePlanarArea } from "../geometry/AutoMovieEnginePlanarArea";
import { AutoMovieEnginePlanarEpsilon } from "../geometry/AutoMovieEnginePlanarEpsilon";
import { ObservationGeometry } from "../internal/built-space-observation/ObservationGeometry";

/** Public operations for Auto Movie Engine Planar Geometry. */
export namespace AutoMovieEnginePlanarGeometry {
  /**
   * Find the area-weighted centroid of a simple closed outline.
   *
   * Either winding is accepted. At near-zero signed area use the vertex mean.
   * An empty outline yields `NaN` coordinates.
   */
  export function outlineCentroid(
    outline: readonly IAutoMoviePlanarPoint[],
  ): IAutoMoviePlanarPoint {
    let doubleArea: number = 0;
    let x: number = 0;
    let y: number = 0;
    for (let index: number = 0; index < outline.length; index++) {
      const from: IAutoMoviePlanarPoint = outline[index]!;
      const to: IAutoMoviePlanarPoint = outline[(index + 1) % outline.length]!;
      const cross: number = from.x * to.y - to.x * from.y;
      doubleArea += cross;
      x += (from.x + to.x) * cross;
      y += (from.y + to.y) * cross;
    }
    if (Math.abs(doubleArea) > ObservationGeometry.Epsilon)
      return { x: x / (3 * doubleArea), y: y / (3 * doubleArea) };
    let sumX: number = 0;
    let sumY: number = 0;
    for (const point of outline) {
      sumX += point.x;
      sumY += point.y;
    }
    return { x: sumX / outline.length, y: sumY / outline.length };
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
   */
  export function outlineHull(
    profile: IAutoMovieOpeningProfile,
  ): IAutoMoviePlanarPoint[] {
    const points: IAutoMoviePlanarPoint[] = profile.outline;
    const winding: number = profile.bulges?.some(
      (bulge: number): boolean => bulge !== 0,
    )
      ? AutoMovieEnginePlanarArea.measureDoubled(points)
      : 0;
    const hull: IAutoMoviePlanarPoint[] = [];
    for (let index: number = 0; index < points.length; ++index) {
      const from: IAutoMoviePlanarPoint = points[index]!;
      const to: IAutoMoviePlanarPoint = points[(index + 1) % points.length]!;
      hull.push(from);
      const bulge: number = profile.bulges?.[index] ?? 0;
      if (bulge === 0 || (bulge > 0 && winding > 0) || (bulge < 0 && winding < 0))
        continue;
      const dx: number = to.x - from.x;
      const dy: number = to.y - from.y;
      const chord: number = Math.hypot(dx, dy);
      // The sagitta of a bulged edge is half its chord times the bulge, and the
      // arc leans to the left of the edge's own direction for a positive bulge.
      const sagitta: number = (chord / 2) * bulge;
      const offsetX: number = (-dy / chord) * sagitta;
      const offsetY: number = (dx / chord) * sagitta;
      hull.push({ x: from.x + offsetX, y: from.y + offsetY });
      hull.push({ x: to.x + offsetX, y: to.y + offsetY });
    }
    return hull;
  }

  /**
   * Classify a point left, right, or on a directed line as `1` , `-1` , or `0`
   * .
   *
   * The cross-product tolerance scales with the greater Manhattan length of
   * the line vector and point offset, with a floor of one for the scale. A
   * degenerate line puts every point on it.
   */
  export function planarSide(
    from: IAutoMoviePlanarPoint,
    to: IAutoMoviePlanarPoint,
    point: IAutoMoviePlanarPoint,
  ): -1 | 0 | 1 {
    const cross: number =
      (to.x - from.x) * (point.y - from.y) - (to.y - from.y) * (point.x - from.x);
    const scale: number = Math.max(
      1,
      Math.abs(to.x - from.x) + Math.abs(to.y - from.y),
      Math.abs(point.x - from.x) + Math.abs(point.y - from.y),
    );
    if (Math.abs(cross) <= AutoMovieEnginePlanarEpsilon * scale) return 0;
    return cross > 0 ? 1 : -1;
  }

  /**
   * Test containment in a simple polygon, including its boundary.
   *
   * Either winding is accepted and an empty ring contains nothing. Edge and
   * vertex contact use {@link pointOnSegment} 's tolerance.
   */
  export function pointInPolygon(
    point: IAutoMoviePlanarPoint,
    polygon: readonly IAutoMoviePlanarPoint[],
  ): boolean {
    for (let index: number = 0; index < polygon.length; ++index)
      if (
        pointOnSegment(
          point,
          polygon[index]!,
          polygon[(index + 1) % polygon.length]!,
        )
      )
        return true;
    return AutoMovieEngineGeometry.pointInPlanarRing(point, polygon);
  }

  /**
   * Test membership in a closed segment, including its endpoints.
   *
   * Require collinearity by {@link planarSide} and a point within the
   * segment's axis-aligned box expanded by `AutoMovieEnginePlanarEpsilon` . A
   * zero-length segment uses the same slack.
   */
  export function pointOnSegment(
    point: IAutoMoviePlanarPoint,
    from: IAutoMoviePlanarPoint,
    to: IAutoMoviePlanarPoint,
  ): boolean {
    return (
      planarSide(from, to, point) === 0 &&
      point.x >= Math.min(from.x, to.x) - AutoMovieEnginePlanarEpsilon &&
      point.x <= Math.max(from.x, to.x) + AutoMovieEnginePlanarEpsilon &&
      point.y >= Math.min(from.y, to.y) - AutoMovieEnginePlanarEpsilon &&
      point.y <= Math.max(from.y, to.y) + AutoMovieEnginePlanarEpsilon
    );
  }

  /**
   * Find the componentwise bounds in the polygon's frame.
   *
   * An empty ring retains infinite extrema. `NaN` coordinates are skipped.
   */
  export function polygonBounds(
    polygon: readonly IAutoMoviePlanarPoint[],
  ): IAutoMoviePolygonBounds.IResult {
    const min: IAutoMoviePlanarPoint = { x: Infinity, y: Infinity };
    const max: IAutoMoviePlanarPoint = { x: -Infinity, y: -Infinity };
    for (const point of polygon) {
      if (point.x < min.x) min.x = point.x;
      if (point.y < min.y) min.y = point.y;
      if (point.x > max.x) max.x = point.x;
      if (point.y > max.y) max.y = point.y;
    }
    return { min, max };
  }

  /**
   * Test whether one simple ring stays within another in the same frame.
   *
   * Boundary contact is allowed. Check intervening intervals where an inner
   * edge meets outer vertices, so exits from a concave ring are detected.
   */
  export function polygonInside(
    inner: readonly IAutoMoviePlanarPoint[],
    outer: readonly IAutoMoviePlanarPoint[],
  ): boolean {
    if (
      inner.some(
        (point: IAutoMoviePlanarPoint): boolean =>
          pointInPolygon(point, outer) === false,
      )
    )
      return false;
    for (let index: number = 0; index < inner.length; ++index) {
      const from: IAutoMoviePlanarPoint = inner[index]!;
      const to: IAutoMoviePlanarPoint = inner[(index + 1) % inner.length]!;
      const axis: "x" | "y" =
        Math.abs(to.x - from.x) >= Math.abs(to.y - from.y) ? "x" : "y";
      const delta: number = to[axis] - from[axis];
      const contacts: number[] = [0, 1];
      for (let other: number = 0; other < outer.length; ++other) {
        if (
          segmentsCross(
            from,
            to,
            outer[other]!,
            outer[(other + 1) % outer.length]!,
          )
        )
          return false;
        const point: IAutoMoviePlanarPoint = outer[other]!;
        if (delta !== 0 && pointOnSegment(point, from, to)) {
          const parameter: number = (point[axis] - from[axis]) / delta;
          if (parameter > 0 && parameter < 1) contacts.push(parameter);
        }
      }
      contacts.sort((left: number, right: number): number => left - right);
      for (let contact: number = 1; contact < contacts.length; ++contact) {
        if (contacts[contact] === contacts[contact - 1]) continue;
        const parameter: number =
          (contacts[contact]! + contacts[contact - 1]!) / 2;
        if (
          !pointInPolygon(
            {
              x: from.x + parameter * (to.x - from.x),
              y: from.y + parameter * (to.y - from.y),
            },
            outer,
          )
        )
          return false;
      }
    }
    return true;
  }

  /**
   * Test whether nonadjacent edges of a closed ring stay disjoint.
   *
   * Vertex contact counts within {@link segmentsTouch} 's tolerance. Check
   * point count, adjacent-edge degeneracy and area separately.
   */
  export function polygonIsSimple(
    polygon: readonly IAutoMoviePlanarPoint[],
  ): boolean {
    const count: number = polygon.length;
    for (let left: number = 0; left < count; ++left)
      for (let right: number = left + 1; right < count; ++right) {
        const adjacent: boolean =
          right === left + 1 || (left === 0 && right === count - 1);
        if (adjacent) continue;
        if (
          segmentsTouch(
            polygon[left]!,
            polygon[(left + 1) % count]!,
            polygon[right]!,
            polygon[(right + 1) % count]!,
          )
        )
          return false;
      }
    return true;
  }

  /**
   * Measure the shortest Euclidean edge, including the closing edge.
   *
   * Empty rings return `Infinity` . A finite single vertex or repeated
   * consecutive vertices gives zero.
   */
  export function polygonShortestEdge(
    polygon: readonly IAutoMoviePlanarPoint[],
  ): number {
    let shortest: number = Infinity;
    for (let index: number = 0; index < polygon.length; ++index) {
      const point: IAutoMoviePlanarPoint = polygon[index]!;
      const next: IAutoMoviePlanarPoint = polygon[(index + 1) % polygon.length]!;
      shortest = Math.min(
        shortest,
        Math.hypot(next.x - point.x, next.y - point.y),
      );
    }
    return shortest;
  }

  /**
   * Test whether two simple, nonempty rings share any point.
   *
   * Both rings use the same frame. Contact and containment count, using
   * {@link segmentsTouch} and {@link pointInPolygon} tolerances.
   */
  export function polygonsOverlap(
    left: readonly IAutoMoviePlanarPoint[],
    right: readonly IAutoMoviePlanarPoint[],
  ): boolean {
    for (let index: number = 0; index < left.length; ++index)
      for (let other: number = 0; other < right.length; ++other)
        if (
          segmentsTouch(
            left[index]!,
            left[(index + 1) % left.length]!,
            right[other]!,
            right[(other + 1) % right.length]!,
          )
        )
          return true;
    return (
      pointInPolygon(left[0]!, right) === true ||
      pointInPolygon(right[0]!, left) === true
    );
  }

  /**
   * Test whether the two segments cross in both interiors.
   *
   * Endpoints within {@link planarSide} 's tolerance are excluded. Use
   * {@link segmentsTouch} for endpoint or collinear contact.
   */
  export function segmentsCross(
    a: IAutoMoviePlanarPoint,
    b: IAutoMoviePlanarPoint,
    c: IAutoMoviePlanarPoint,
    d: IAutoMoviePlanarPoint,
  ): boolean {
    const first: number = planarSide(c, d, a);
    const second: number = planarSide(c, d, b);
    const third: number = planarSide(a, b, c);
    const fourth: number = planarSide(a, b, d);
    return (
      first !== 0 &&
      second !== 0 &&
      third !== 0 &&
      fourth !== 0 &&
      first !== second &&
      third !== fourth
    );
  }

  /**
   * Test whether two closed segments share a point.
   *
   * Proper crossings, endpoints and collinear overlap count within
   * {@link pointOnSegment} 's tolerance.
   */
  export function segmentsTouch(
    a: IAutoMoviePlanarPoint,
    b: IAutoMoviePlanarPoint,
    c: IAutoMoviePlanarPoint,
    d: IAutoMoviePlanarPoint,
  ): boolean {
    return (
      segmentsCross(a, b, c, d) ||
      pointOnSegment(a, c, d) ||
      pointOnSegment(b, c, d) ||
      pointOnSegment(c, a, b) ||
      pointOnSegment(d, a, b)
    );
  }
}
