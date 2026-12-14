import type {
  IAutoMovieHeightSurface,
  IAutoMoviePropSupportFace,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareConvexHull2D } from "../convex-hull/hullQueries";
import { footprintRing } from "../space-footprint/footprintRing";
import { prepareSurfaceGround } from "../surface-ground/prepareSurfaceGround";
import { dot } from "../vectors/vector3";
import type { IGroup } from "./IGroup";
import type { IOrderedFace } from "./IOrderedFace";
import type { ITriangle } from "./ITriangle";
import { compareTriangles } from "./compareTriangles";

/*
 * One part's triangles of one orientation grouped into coplanar faces, in face
 * order.
 */
export function partFaces(
  triangles: ITriangle[],
  tolerance: number,
): IAutoMoviePropSupportFace[] {
  // A canonical triangle order first, so the groups the greedy pass seeds do
  // not depend on the order the mesh lists its triangles in. Seeds then arrive
  // in ascending offset, and a group whose offset lies more than the tolerance
  // below the triangle's cannot take it, so the backward scan stops there and a
  // terrain-sized mesh of distinct planes stays linear rather than quadratic.
  triangles.sort(compareTriangles);
  const groups: IGroup[] = [];
  for (const triangle of triangles) {
    let group: IGroup | undefined;
    for (let index: number = groups.length - 1; index >= 0; --index) {
      const candidate: IGroup = groups[index]!;
      if (candidate.offset < triangle.offset - tolerance) break;
      if (
        triangle.vertices.every(
          (vertex: IAutoMovieVector3): boolean =>
            Math.abs(
              dot(candidate.normal, vertex) -
                candidate.offset,
            ) <= tolerance,
        )
      ) {
        group = candidate;
        break;
      }
    }
    if (group === undefined)
      groups.push({
        normal: triangle.normal,
        offset: triangle.offset,
        points: [...triangle.vertices],
      });
    else group.points.push(...triangle.vertices);
  }
  const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
    prepareConvexHull2D();
  return groups
    .map((group: IGroup): IOrderedFace => {
      const hull: IAutoMovieVector3[] = hullOf(group.points);
      const height: IAutoMovieHeightSurface = {
        height: {
          kind: "plane",
          originHeight: group.offset / group.normal.y,
          slopeX: -group.normal.x / group.normal.y,
          slopeZ: -group.normal.z / group.normal.y,
        },
      };
      return {
        first: hull[0]!,
        level: prepareSurfaceGround(height)(hull[0]!.x, hull[0]!.z),
        face: {
          polygon: {
            outer: footprintRing(hull),
            holes: [],
          },
          height,
        },
      };
    })
    .sort(
      (a: IOrderedFace, b: IOrderedFace): number =>
        a.level - b.level || a.first.x - b.first.x || a.first.z - b.first.z,
    )
    .map((entry: IOrderedFace): IAutoMoviePropSupportFace => entry.face);
}
