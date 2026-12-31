import type {
  IAutoMovieRigSiteOnLoose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import type { IMeshPlace } from "../mesh-follow/IMeshPlace";
import { boxMeshSheet } from "../mesh-follow/boxMeshSheet";
import { findMeshPlace } from "../mesh-follow/findMeshPlace";
import { carryingShares } from "./carryingShares";

/**
 * Locate several sites on one snapshot of a sheet. Face numbers follow
 * the input order, including coincident faces and ties along shared edges.
 *
 * @param points Mesh vertex positions, metres.
 * @param triangles Three vertex indices per triangle.
 * @returns A query in the mesh frame, with the same weights as carryingPoints.
 */
export function prepareCarryingPoints(
  points: readonly IAutoMovieVector3[],
  triangles: Uint32Array,
): (place: IAutoMovieVector3) => readonly IAutoMovieRigSiteOnLoose.IPoint[] {
  const indices: Uint32Array = triangles.slice();
  const positions: Float64Array = new Float64Array(3 * points.length);
  for (let i: number = 0; i < points.length; ++i) {
    const point: IAutoMovieVector3 = points[i]!;
    positions[3 * i] = point.x;
    positions[3 * i + 1] = point.y;
    positions[3 * i + 2] = point.z;
  }
  const root = boxMeshSheet({ indices }, positions);
  const reach = Math.max(...root.low.map(Math.abs), ...root.high.map(Math.abs));
  const allowance = powerOfTwo(-39);
  return ({ x, y, z }) => {
    // The nine AB, AC, AP components in closestPointOnTriangle are
    // each bounded by twice the coordinate reach. Allow its 2^-40 s²
    // error once for the face reading and again for box rounding.
    const size = 18 * Math.max(reach, Math.abs(x), Math.abs(y), Math.abs(z));
    const rounding = allowance * size * size + 16 * Number.MIN_VALUE;
    const place: IMeshPlace | null = findMeshPlace(
      root, indices, positions, [x, y, z], Infinity, undefined, Infinity, rounding,
    );
    return place === null ? [] : carryingShares(indices, 3 * place.face, place.shares);
  };
}
