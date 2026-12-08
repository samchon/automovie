import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import { buildPhysicalHullFaces } from "../internal/convex-hull/physical-hull/buildPhysicalHullFaces";
import { mirrorPhysicalHullFaces } from "../internal/convex-hull/physical-hull/mirrorPhysicalHullFaces";
import { mirrorPhysicalHullPoints } from "../internal/convex-hull/physical-hull/mirrorPhysicalHullPoints";
import { shiftPhysicalHullPoints } from "../internal/convex-hull/physical-hull/shiftPhysicalHullPoints";

/** Convex hull records of collider point sets. */
export namespace AutoMovieEnginePhysicalHullFaces {
  /**
   * Build the hull record of a point set.
   *
   * A face is a plane through three points with none in front; all points
   * within `tolerance` of it join, so a flat ring is one face, and their
   * planar hull orders its counter-clockwise loop. A set spanning no volume
   * has no face. Each call searches afresh, so a repeatedly queried shape
   * carries its hull on its record.
   *
   * @param points Shape-local points, metres.
   * @returns The faces, vertices, vertex mean, outer and inner radii about
   *   that mean, and the deepest input point's depth below the surface.
   */
  export function build(
    points: readonly IAutoMovieVector3[],
  ): IAutoMoviePhysicalHullFaces.IHull {
    return buildPhysicalHullFaces(points);
  }

  /**
   * Reflect points in X, by `diag(-1, 1, 1)`.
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
   * Translate points by `-by` into fresh records.
   *
   * @param points Shape-local points, metres.
   * @param by The offset subtracted from every point, metres.
   * @returns The translated points.
   */
  export function shift(
    points: readonly IAutoMovieVector3[],
    by: IAutoMovieVector3,
  ): IAutoMovieVector3[] {
    return shiftPhysicalHullPoints(points, by);
  }

  /**
   * Derive the hull of reflected points from their source's hull.
   *
   * Face order and tolerance stay the source's; normals reflect and loops are
   * reordered on the reflected coordinates.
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
