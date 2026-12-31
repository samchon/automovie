import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import { buildPhysicalHullFaces } from "../../internal/convex-hull/physical-hull/buildPhysicalHullFaces";
import { copyPhysicalHullFaces } from "../../internal/convex-hull/physical-hull/copyPhysicalHullFaces";
import { mirrorPhysicalHullFaces } from "../../internal/convex-hull/physical-hull/mirrorPhysicalHullFaces";
import { mirrorPhysicalHullPoints } from "../../internal/convex-hull/physical-hull/mirrorPhysicalHullPoints";
import { shiftPhysicalHullFaces } from "../../internal/convex-hull/physical-hull/shiftPhysicalHullFaces";
import { shiftPhysicalHullPoints } from "../../internal/convex-hull/physical-hull/shiftPhysicalHullPoints";

/** Convex hull records of collider point sets. */
export namespace AutoMovieGeometryPhysicalHullFaces {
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
   * @param includeTables Whether to install lazy `flat` and `edges` tables (default true).
   * @returns The faces, vertices, vertex mean, outer and inner radii about
   *   that mean, and the deepest input point's depth below the surface.
   */
  export function build(
    points: readonly IAutoMovieVector3[],
    includeTables: boolean = true,
  ): IAutoMoviePhysicalHullFaces.IHull {
    return buildPhysicalHullFaces(points, includeTables);
  }

  /**
   * Copy a built hull without repeating the supporting plane search.
   *
   * @param source The unmodified hull of an identical ordered point set.
   * @returns Independent faces, vertices and summary with fresh lazy tables.
   *   Source tables are never read, even when already materialized.
   */
  export function copyHull(
    source: IAutoMoviePhysicalHullFaces.IHull,
  ): IAutoMoviePhysicalHullFaces.IHull {
    return copyPhysicalHullFaces(source);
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
   * Translate a built hull record by `-by` without rerunning hull extraction.
   *
   * @param source The source hull record.
   * @param by The offset subtracted from every vertex and plane, metres.
   * @returns The translated hull record with fresh lazy plane and edge tables.
   */
  export function shiftHull(
    source: IAutoMoviePhysicalHullFaces.IHull,
    by: IAutoMovieVector3,
  ): IAutoMoviePhysicalHullFaces.IHull {
    return shiftPhysicalHullFaces(source, by);
  }

  /**
   * Derive the hull of reflected points from their source's hull.
   *
   * Face order and tolerance stay the source's. Normals reflect, and loops run
   * backwards from the corner at which `build` starts a loop of that normal. A
   * corner without its reflected point raises a RangeError.
   *
   * @param points The source's points reflected by `mirrorX`, in their order.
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
