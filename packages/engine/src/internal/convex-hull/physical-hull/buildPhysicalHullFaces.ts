import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPhysicalHullPlaneFace } from "./IPhysicalHullPlaneFace";
import type { IPhysicalHullPlaneResult } from "./IPhysicalHullPlaneResult";
import { physicalHullPlanes } from "./physicalHullPlanes";
import { physicalHullTriangles } from "./physicalHullTriangles";
import { summarizePhysicalHullFaces } from "./summarizePhysicalHullFaces";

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
export function buildPhysicalHullFaces(
  points: readonly IAutoMovieVector3[],
  includeTables: boolean = true,
): IAutoMoviePhysicalHullFaces.IHull {
  const count: number = points.length;
  let maxSquared: number = 0;
  for (let i: number = 0; i < count; i++) {
    const pi: IAutoMovieVector3 = points[i]!;
    const ix: number = pi.x;
    const iy: number = pi.y;
    const iz: number = pi.z;
    for (let j: number = i + 1; j < count; j++) {
      const pj: IAutoMovieVector3 = points[j]!;
      const dx: number = pj.x - ix;
      const dy: number = pj.y - iy;
      const dz: number = pj.z - iz;
      const sq: number = dx * dx + dy * dy + dz * dz;
      if (sq > maxSquared) maxSquared = sq;
    }
  }
  const extent: number = Math.sqrt(maxSquared);
  const tolerance: number = 1e-9 * extent;

  const planes: IPhysicalHullPlaneResult = physicalHullPlanes(
    points,
    extent,
    tolerance,
    physicalHullTriangles(points, tolerance),
    false,
  )!;
  const used: boolean[] = points.map((): boolean => false);
  const faces: IAutoMoviePhysicalHullFaces.IFace[] = planes.faces.map(
    (face: IPhysicalHullPlaneFace): IAutoMoviePhysicalHullFaces.IFace => {
      for (const index of face.loop) used[index] = true;
      return {
        normal: face.normal,
        offset: face.offset,
        loop: face.loop.map(
          (index: number): IAutoMovieVector3 => points[index]!,
        ),
      };
    },
  );
  return summarizePhysicalHullFaces(
    points,
    faces,
    used,
    tolerance,
    includeTables,
  );
}
