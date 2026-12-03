// Ported from IHMC Robotics, Euclid (Apache-2.0):
// src/geometry/java/us/ihmc/euclid/geometry/tools/EuclidGeometryPolygonTools.java
// (lineOfSightStartIndex, lineOfSightEndIndex, canObserverSeeEdge and
// orthogonal projection).
import type { AutoMovieEnginePhysicalPlanarPolygon } from "./AutoMovieEnginePhysicalPlanarPolygon";

/**
 * The edge geometry convex planar polygons are read with
 * (`AutoMovieEnginePhysicalPlanarPolygon`): cross products, the outer side of
 * an edge, the edges a point can see, and points' distances to segments and
 * boundaries.
 *
 * @see https://github.com/ihmcrobotics/euclid/blob/0.11.0/src/geometry/java/us/ihmc/euclid/geometry/tools/EuclidGeometryPolygonTools.java
 */
export namespace AutoMovieEnginePhysicalPlanarPolygonEdges {
  /** The reader of the z-component of (a - o) x (b - o) at b. */
  export function prepareCross(
    o: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
    a: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  ): (b: AutoMovieEnginePhysicalPlanarPolygon.IPoint) => number {
    const { x, y }: AutoMovieEnginePhysicalPlanarPolygon.IPoint = o;
    const dx: number = a.x - x;
    const dy: number = a.y - y;
    return (b: AutoMovieEnginePhysicalPlanarPolygon.IPoint): number =>
      dx * (b.y - y) - dy * (b.x - x);
  }

  /**
   * Whether a point is strictly on the outer side of a clockwise polygon's edge
   * a -> b, its left (Euclid `canObserverSeeEdge`, `isPoint2DOnSideOfLine2D`).
   */
  export function prepareOuter(
    a: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
    b: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  ): (point: AutoMovieEnginePhysicalPlanarPolygon.IPoint) => boolean {
    const cross: (
      point: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
    ) => number = prepareCross(a, b);
    return (point: AutoMovieEnginePhysicalPlanarPolygon.IPoint): boolean =>
      cross(point) > 0;
  }

  /**
   * The indices of a clockwise polygon's line-of-sight start and end vertices
   * from an observer (Euclid `lineOfSightStartIndex`, `lineOfSightEndIndex`):
   * the start begins the first visible edge after an invisible one, the end
   * begins the first invisible edge after a visible one; undefined when the
   * observer sees no edge.
   */
  export function prepareLineOfSight(
    polygon: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
  ): (
    observer: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  ) => ILineOfSightResult | undefined {
    const n: number = polygon.length;
    if (n === 0) return (): undefined => undefined;
    if (n === 1) {
      const { x, y }: AutoMovieEnginePhysicalPlanarPolygon.IPoint = polygon[0]!;
      return (observer): ILineOfSightResult | undefined =>
        x === observer.x && y === observer.y
          ? undefined
          : { start: 0, end: 0 };
    }
    if (n === 2) {
      const distance: (
        point: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
      ) => number = prepareSegmentDistance(polygon);
      const outer: (
        point: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
      ) => boolean = prepareOuter(polygon[0]!, polygon[1]!);
      return (observer): ILineOfSightResult | undefined => {
        if (distance(observer) <= 0) return undefined;
        const onSide: boolean = outer(observer);
        return onSide ? { start: 0, end: 1 } : { start: 1, end: 0 };
      };
    }
    const sees: readonly ((
      point: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
    ) => boolean)[] = polygon.map((a, i) =>
      prepareOuter(a, polygon[(i + 1) % n]!),
    );
    return (observer): ILineOfSightResult | undefined => {
      let start: number = -1;
      let end: number = -1;
      let previous: boolean = sees[n - 1]!(observer);
      for (let edge: number = 0; edge < n; edge++) {
        const now: boolean = sees[edge]!(observer);
        if (!previous && now && start < 0) start = edge;
        if (previous && !now && end < 0) end = edge;
        previous = now;
      }
      return start >= 0 && end >= 0 ? { start, end } : undefined;
    };
  }

  /** The distance from a point to a polygon of one or two vertices, metres. */
  export function prepareSegmentDistance(
    polygon: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
  ): (point: AutoMovieEnginePhysicalPlanarPolygon.IPoint) => number {
    const first: AutoMovieEnginePhysicalPlanarPolygon.IPoint = polygon[0]!;
    if (polygon.length === 1)
      return (point): number =>
        Math.hypot(point.x - first.x, point.y - first.y);
    const nearest: (
      point: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
    ) => INearestOnSegmentResult = prepareNearestOnSegment(first, polygon[1]!);
    return (point): number => nearest(point).distance;
  }

  /** The nearest boundary point of a polygon to a point, and its distance. */
  export function prepareBoundary(
    polygon: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
  ): (point: AutoMovieEnginePhysicalPlanarPolygon.IPoint) => IBoundaryResult {
    if (polygon.length === 1) {
      const first: AutoMovieEnginePhysicalPlanarPolygon.IPoint = polygon[0]!;
      return (point): IBoundaryResult => ({
        nearest: { ...first },
        distance: Math.hypot(point.x - first.x, point.y - first.y),
      });
    }
    const edges: readonly ((
      point: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
    ) => INearestOnSegmentResult)[] = (
      polygon.length === 2 ? polygon.slice(0, 1) : polygon
    ).map((a, i) =>
      prepareNearestOnSegment(a, polygon[(i + 1) % polygon.length]!),
    );
    return (point): IBoundaryResult => {
      let best: IBoundaryBest = {
        nearest: { ...point },
        distance: Infinity,
      };
      for (let i: number = 0; i < edges.length; i++) {
        const candidate: INearestOnSegmentResult = edges[i]!(point);
        if (candidate.distance < best.distance) best = candidate;
      }
      return best;
    };
  }

  /** The nearest point of segment a b to a point, and its distance. */
  export function prepareNearestOnSegment(
    a: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
    b: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  ): (
    point: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  ) => INearestOnSegmentResult {
    const { x, y }: AutoMovieEnginePhysicalPlanarPolygon.IPoint = a;
    const dx: number = b.x - x;
    const dy: number = b.y - y;
    const length2: number = dx * dx + dy * dy;
    return (point): INearestOnSegmentResult => {
      const u: number =
        length2 > 0
          ? Math.max(
              0,
              Math.min(1, ((point.x - x) * dx + (point.y - y) * dy) / length2),
            )
          : 0;
      const nearest: AutoMovieEnginePhysicalPlanarPolygon.IPoint = {
        x: x + dx * u,
        y: y + dy * u,
      };
      return {
        nearest,
        distance: Math.hypot(point.x - nearest.x, point.y - nearest.y),
      };
    };
  }

  /** The result of `prepareLineOfSight`'s reader. */
  export interface ILineOfSightResult {
    /** The vertex beginning the first visible edge after an invisible one. */
    start: number;

    /** The vertex beginning the first invisible edge after a visible one. */
    end: number;
  }

  /** The result of `prepareBoundary`'s reader. */
  export interface IBoundaryResult {
    /** The nearest boundary point. */
    nearest: AutoMovieEnginePhysicalPlanarPolygon.IPoint;

    /** Its distance from the point, metres. */
    distance: number;
  }

  interface IBoundaryBest {
    nearest: AutoMovieEnginePhysicalPlanarPolygon.IPoint;
    distance: number;
  }

  /** The result of `prepareNearestOnSegment`'s reader. */
  export interface INearestOnSegmentResult {
    /** The nearest point of the segment. */
    nearest: AutoMovieEnginePhysicalPlanarPolygon.IPoint;

    /** Its distance from the point, metres. */
    distance: number;
  }
}
