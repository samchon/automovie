// Ported from IHMC Robotics, Euclid (Apache-2.0):
// src/geometry/java/us/ihmc/euclid/geometry/tools/EuclidGeometryPolygonTools.java
// (lineOfSightStartIndex, lineOfSightEndIndex, canObserverSeeEdge and
// orthogonal projection).
import { prepareBoundary as prepareBoundaryInternal } from "../internal/planar-polygon-edges/prepareBoundary";
import { prepareCross as prepareCrossInternal } from "../internal/planar-polygon-edges/prepareCross";
import { prepareLineOfSight as prepareLineOfSightInternal } from "../internal/planar-polygon-edges/prepareLineOfSight";
import { prepareNearestOnSegment as prepareNearestOnSegmentInternal } from "../internal/planar-polygon-edges/prepareNearestOnSegment";
import { prepareOuter as prepareOuterInternal } from "../internal/planar-polygon-edges/prepareOuter";
import { prepareSegmentDistance as prepareSegmentDistanceInternal } from "../internal/planar-polygon-edges/prepareSegmentDistance";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "./AutoMovieEnginePhysicalPlanarPolygon";

/**
 * Edge geometry of convex floor polygons, after IHMC Euclid.
 *
 * Cross products, outer sides, visible edges and point distances to segments
 * and boundaries.
 *
 * @see https://github.com/ihmcrobotics/euclid/blob/0.11.0/src/geometry/java/us/ihmc/euclid/geometry/tools/EuclidGeometryPolygonTools.java
 */
export namespace AutoMovieEnginePhysicalPlanarPolygonEdges {
  /** The reader of the z-component of (a - o) x (b - o) at b. */
  export function prepareCross(
    o: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
    a: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  ): (b: AutoMovieEnginePhysicalPlanarPolygon.IPoint) => number {
    return prepareCrossInternal(o, a);
  }

  /**
   * Test whether a point is strictly outside a clockwise edge `a → b`.
   *
   * Outside is its left (Euclid `canObserverSeeEdge`).
   */
  export function prepareOuter(
    a: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
    b: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  ): (point: AutoMovieEnginePhysicalPlanarPolygon.IPoint) => boolean {
    return prepareOuterInternal(a, b);
  }

  /**
   * Prepare a reader of an observer's line-of-sight vertex indices.
   *
   * The start begins the first visible edge after an invisible one, the end
   * the first invisible edge after a visible one; undefined when no edge is
   * visible (Euclid `lineOfSightStartIndex`, `lineOfSightEndIndex`).
   */
  export function prepareLineOfSight(
    polygon: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
  ): (
    observer: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  ) => ILineOfSightResult | undefined {
    return prepareLineOfSightInternal(polygon);
  }

  /** The distance from a point to a polygon of one or two vertices, metres. */
  export function prepareSegmentDistance(
    polygon: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
  ): (point: AutoMovieEnginePhysicalPlanarPolygon.IPoint) => number {
    return prepareSegmentDistanceInternal(polygon);
  }

  /** The nearest boundary point of a polygon to a point, and its distance. */
  export function prepareBoundary(
    polygon: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
  ): (point: AutoMovieEnginePhysicalPlanarPolygon.IPoint) => IBoundaryResult {
    return prepareBoundaryInternal(polygon);
  }

  /** The nearest point of segment a b to a point, and its distance. */
  export function prepareNearestOnSegment(
    a: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
    b: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  ): (
    point: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  ) => INearestOnSegmentResult {
    return prepareNearestOnSegmentInternal(a, b);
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

  /** The result of `prepareNearestOnSegment`'s reader. */
  export interface INearestOnSegmentResult {
    /** The nearest point of the segment. */
    nearest: AutoMovieEnginePhysicalPlanarPolygon.IPoint;

    /** Its distance from the point, metres. */
    distance: number;
  }
}
