// Ported from IHMC Robotics, Euclid (Apache-2.0):
// src/geometry/java/us/ihmc/euclid/geometry/tools/EuclidGeometryPolygonTools.java
// (computeConvexPolygon2DArea, lineOfSightStartIndex, lineOfSightEndIndex,
// canObserverSeeEdge, isPoint2DInsideConvexPolygon2D, signed distance and
// orthogonal projection), and ConvexPolygon2D.scale.
import { measurePlanarArea } from "../../internal/planar-area/measurePlanarArea";
import { PLANAR_POLYGON_EPSILON } from "../../internal/planar-polygon/PLANAR_POLYGON_EPSILON";
import { planarPolygonCentroid } from "../../internal/planar-polygon/planarPolygonCentroid";
import { planarPolygonHull } from "../../internal/planar-polygon/planarPolygonHull";
import { planarPolygonRows } from "../../internal/planar-polygon/planarPolygonRows";
import { preparePlanarPolygonInside } from "../../internal/planar-polygon/preparePlanarPolygonInside";
import { preparePlanarPolygonIntersect } from "../../internal/planar-polygon/preparePlanarPolygonIntersect";
import { preparePlanarPolygonLocal } from "../../internal/planar-polygon/preparePlanarPolygonLocal";
import { preparePlanarPolygonProject } from "../../internal/planar-polygon/preparePlanarPolygonProject";
import { preparePlanarPolygonSignedDistance } from "../../internal/planar-polygon/preparePlanarPolygonSignedDistance";
import { preparePlanarPolygonVisible } from "../../internal/planar-polygon/preparePlanarPolygonVisible";
import { preparePlanarPolygonWorld } from "../../internal/planar-polygon/preparePlanarPolygonWorld";
import { scalePlanarPolygon } from "../../internal/planar-polygon/scalePlanarPolygon";
import { shrinkPlanarPolygon } from "../../internal/planar-polygon/shrinkPlanarPolygon";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../solver/AutoMovieCorePhysicalIcpPlannerTools";

/**
 * Convex polygons in a floor frame, after IHMC Euclid's `ConvexPolygon2D`.
 *
 * The ported balance modules read these semantics: vertices clockwise, an
 * empty polygon of zero area and NaN centroid, one or two vertices of zero
 * area centred on their mean, and a point on an edge inside. Points are
 * `{ x, y }`, x forward and y to the left, as IHMC's sole frames; a frame is
 * an origin and forward direction on the y-up world floor.
 *
 * @see https://github.com/ihmcrobotics/euclid/blob/0.11.0/src/geometry/java/us/ihmc/euclid/geometry/tools/EuclidGeometryPolygonTools.java
 */
export namespace AutoMovieCorePhysicalPlanarPolygon {
  /** A point of the frame, metres. */
  export interface IPoint {
    /** Forward. */
    x: number;

    /** To the left. */
    y: number;
  }

  /** A floor frame by its origin and forward unit direction. */
  export interface IFrame {
    /** The origin's world x and z. */
    origin: AutoMovieCorePhysicalIcpPlannerTools.IFloor;

    /** The forward direction's world x and z, unit length. */
    forward: AutoMovieCorePhysicalIcpPlannerTools.IFloor;
  }

  /**
   * Prepare a reader of a world floor point in the frame.
   *
   * Left is up × forward, `(forward.z, -forward.x)` in world x and z.
   *
   * @param frame The frame.
   * @returns The reader of a world point, its y ignored, in the frame.
   */
  export function prepareLocal(frame: IFrame): (point: ILocalPoint) => IPoint {
    return preparePlanarPolygonLocal(frame);
  }

  /**
   * Prepare a reader of a frame point on the world floor.
   *
   * The inverse of `prepareLocal`.
   *
   * @param frame The frame.
   * @returns The reader of a frame point's world x and z.
   */
  export function prepareWorld(
    frame: IFrame,
  ): (point: IPoint) => IWorldResult {
    return preparePlanarPolygonWorld(frame);
  }

  /**
   * Compute the clockwise convex hull of points.
   *
   * Duplicates within `EPSILON` and collinear vertices are removed. Andrew's
   * monotone chain finds the vertices Euclid's gift wrapping keeps.
   *
   * @param points The points.
   * @returns The hull's vertices, clockwise; one or two vertices for a point or
   *   a segment.
   */
  export function hull(points: readonly IPoint[]): IPoint[] {
    return planarPolygonHull(points);
  }

  /**
   * Measure a polygon's area by the shoelace sum, in square metres.
   *
   * Zero below three vertices (Euclid `computeConvexPolygon2DArea`).
   *
   * @param polygon The clockwise polygon.
   * @returns The area.
   */
  export function area(polygon: readonly IPoint[]): number {
    return Math.abs(measurePlanarArea(polygon));
  }

  /**
   * Compute a polygon's area centroid.
   *
   * NaN for no vertex, the vertices' mean for one or two (Euclid
   * `computeConvexPolygon2DArea`).
   *
   * @param polygon The clockwise polygon.
   * @returns The centroid.
   */
  export function centroid(polygon: readonly IPoint[]): IPoint {
    return planarPolygonCentroid(polygon);
  }

  /**
   * Prepare a reader of the vertices an outside observer sees.
   *
   * They run from the line of sight's end vertex back to its start, as IHMC's
   * `computeVisibleVerticesFromOutsideLeftToRightCopy` lists them.
   *
   * @param polygon The clockwise polygon.
   * @returns The reader of the vertices an observer sees, or undefined when the
   *   observer is inside or on the polygon, or the polygon is empty.
   */
  export function prepareVisible(
    polygon: readonly IPoint[],
  ): (observer: IPoint) => IPoint[] | undefined {
    return preparePlanarPolygonVisible(polygon);
  }

  /**
   * Prepare a test of a point inside a polygon or on its boundary.
   *
   * On the vertex for one vertex, on the segment for two, else on no edge's
   * outer side (Euclid `isPoint2DInsideConvexPolygon2D`, no epsilon).
   *
   * @param polygon The clockwise polygon.
   * @returns The reader of whether a point is inside.
   */
  export function prepareInside(
    polygon: readonly IPoint[],
  ): (point: IPoint) => boolean {
    return preparePlanarPolygonInside(polygon);
  }

  /**
   * Prepare a reader of a point's signed distance to a polygon, in metres.
   *
   * Negative inside (Euclid `signedDistance`).
   *
   * @param polygon The clockwise polygon.
   * @returns The reader of a point's signed distance; not a number for an empty
   *   polygon.
   */
  export function prepareSignedDistance(
    polygon: readonly IPoint[],
  ): (point: IPoint) => number {
    return preparePlanarPolygonSignedDistance(polygon);
  }

  /**
   * Prepare a reader of a point's orthogonal projection onto a polygon.
   *
   * The point itself inside, else the nearest boundary point (Euclid
   * `orthogonalProjection`).
   *
   * @param polygon The clockwise polygon, not empty.
   * @param inside Prepared containment test for `polygon`; prepared from
   *   `polygon` when omitted.
   * @returns The reader of a point's projection.
   */
  export function prepareProject(
    polygon: readonly IPoint[],
    inside: (point: IPoint) => boolean = preparePlanarPolygonInside(polygon),
  ): (point: IPoint) => IPoint {
    return preparePlanarPolygonProject(polygon, inside);
  }

  /**
   * Intersect two convex polygons.
   *
   * Clips the first by each of the second's edges (Sutherland and Hodgman
   * 1974), the point set of IHMC's `computeIntersectionOfPolygons`.
   *
   * @param first A clockwise polygon.
   * @param second A clockwise polygon.
   * @returns The intersection, clockwise; empty when they do not meet.
   */
  export function intersect(
    first: readonly IPoint[],
    second: readonly IPoint[],
  ): IPoint[] {
    return preparePlanarPolygonIntersect(second)(first);
  }

  /**
   * Prepare a clipper of subjects by a clockwise polygon's edges.
   *
   * Point and segment cases match `intersect`.
   */
  export function prepareIntersect(
    second: readonly IPoint[],
  ): (first: readonly IPoint[]) => IPoint[] {
    return preparePlanarPolygonIntersect(second);
  }

  /**
   * Scale a polygon about a point.
   *
   * Each vertex moves to `about + factor (vertex - about)` (Euclid
   * `ConvexPolygon2D.scale`).
   *
   * @param polygon The polygon.
   * @param about The fixed point.
   * @param factor The scale.
   * @returns The scaled polygon, in the same order.
   */
  export function scale(
    polygon: readonly IPoint[],
    about: IPoint,
    factor: number,
  ): IPoint[] {
    return scalePlanarPolygon(polygon, about, factor);
  }

  /**
   * Shrink a polygon inward by a distance.
   *
   * Each edge line moves in and the polygon is clipped by them; too small a
   * polygon collapses to its centroid. A segment shortens at each end, down to
   * its middle; a point stays. A distance within 1e-10 of zero changes
   * nothing (IHMC `ConvexPolygonScaler.scaleConvexPolygon` l.75-190).
   *
   * @param polygon The clockwise polygon.
   * @param distance The inward distance, metres, not negative.
   * @returns The shrunk polygon, clockwise.
   */
  export function shrink(
    polygon: readonly IPoint[],
    distance: number,
  ): IPoint[] {
    return shrinkPlanarPolygon(polygon, distance);
  }

  /**
   * Build the rows `A p <= b` that hold a point inside a polygon.
   *
   * One left-normal row per edge for three or more vertices; a segment's line
   * and two end caps, or a point's box when it is no longer than twice
   * `inside`; four bounds for one vertex (IHMC
   * `PolygonWiggler.convertToInequalityConstraints` l.287-420).
   *
   * @param polygon The clockwise polygon, not empty.
   * @param inside The distance a segment's caps keep inside, metres; the
   *   polygon rows keep none, as the reference passes zero for them.
   * @returns The rows, each `{ a: [ax, ay], b }`.
   */
  export function rows(
    polygon: readonly IPoint[],
    inside: number = 0,
  ): IRowsResultItem[] {
    return planarPolygonRows(polygon, inside);
  }

  /** Euclid's polygon tolerance for coincident vertices, metres. */
  export const EPSILON: number = PLANAR_POLYGON_EPSILON;

  /** The `point` argument of `prepareLocal`'s reader. */
  export interface ILocalPoint {
    /** The world x coordinate, metres. */
    x: number;

    /** The world z coordinate, metres. */
    z: number;
  }

  /** The result of `prepareWorld`'s reader. */
  export interface IWorldResult {
    /** The world x coordinate, metres. */
    x: number;

    /** The world z coordinate, metres. */
    z: number;
  }

  /** One element of the result of `rows`. */
  export interface IRowsResultItem {
    /** The row's coefficients `[ax, ay]` on the frame's x and y. */
    a: [number, number];

    /** The row's bound, metres: the point holds where `a . p <= b`. */
    b: number;
  }
}
