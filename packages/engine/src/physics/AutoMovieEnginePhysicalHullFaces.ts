import type { IAutoMoviePhysicalHullFaces, IAutoMovieVector3 } from "@automovie/interface";

import { buildPhysicalHullFaces } from "../internal/convex-hull/physical-hull/buildPhysicalHullFaces";
import { mirrorPhysicalHullFaces } from "../internal/convex-hull/physical-hull/mirrorPhysicalHullFaces";
import { mirrorPhysicalHullPoints } from "../internal/convex-hull/physical-hull/mirrorPhysicalHullPoints";
import { shiftPhysicalHullPoints } from "../internal/convex-hull/physical-hull/shiftPhysicalHullPoints";

/** The hull record and its face. */
export namespace AutoMovieEnginePhysicalHullFaces {
  /**
   * The faces of the convex hull of a point set: each face's outward unit
   * normal, its plane offset along that normal and its vertex loop, counter
   * clockwise seen from outside.
   *
   * A plane through three points is a face when no point lies in front of it;
   * every point on that plane then belongs to the face, and their planar convex
   * hull (Andrew's monotone chain) orders the loop. Points within `tolerance`
   * of a plane count as on it, so a flat ring of many points yields one face
   * rather than a fan of slivers. A point set that spans no volume has no
   * face.
   *
   * Every call searches afresh; a shape that is queried repeatedly carries its
   * hull on its record (`createPhysicalHullShape`) instead of calling this
   * again.
   *
   * @param points Shape-local points, metres.
   * @returns The hull's faces, its vertices, the mean of its vertices, the
   *   radii about that mean of a sphere containing the hull and of one inside
   *   it, and how deep any input point lies below the surface.
   */
  export function build(
    points: readonly IAutoMovieVector3[],
  ): IAutoMoviePhysicalHullFaces.IHull {
    return buildPhysicalHullFaces(points);
  }

  /**
   * Produce fresh points reflected in X, the isometry M=diag(-1,1,1).
   *
   * @param points Shape-local points, metres.
   * @returns The reflected points, owned by the caller.
   */
  export function mirrorX(
    points: readonly IAutoMovieVector3[],
  ): IAutoMovieVector3[] {
    return mirrorPhysicalHullPoints(points);
  }

  /**
   * Produce fresh points translated by `-by`.
   *
   * @param points Shape-local points, metres.
   * @param by The offset subtracted from every point, metres.
   * @returns The translated points, each `point - by` by component.
   */
  export function shift(
    points: readonly IAutoMovieVector3[],
    by: IAutoMovieVector3,
  ): IAutoMovieVector3[] {
    return shiftPhysicalHullPoints(points, by);
  }

  /**
   * The hull of reflected points from the hull of their source: face order and
   * tolerance stay the source's, each normal is reflected with the points, and
   * each loop is ordered again on the reflected coordinates.
   *
   * @param points The source's points reflected by `mirrorX`.
   * @param source The hull of the source points.
   * @returns The hull of `points`.
   */
  export function mirrorHull(
    points: readonly IAutoMovieVector3[],
    source: IAutoMoviePhysicalHullFaces.IHull,
  ): IAutoMoviePhysicalHullFaces.IHull {
    return mirrorPhysicalHullFaces(points, source);
  }
}
