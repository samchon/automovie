import { nestedCoordinateRounding } from "../scalar-arithmetic/nestedCoordinateRounding";

/**
 * Distance in metres within which a point counts as lying on a mesh, because
 * the point and the mesh came there through nested frames.
 */
export function meshSurfaceRounding(positions: ArrayLike<number>): number {
  let reach: number = 0;
  for (let i: number = 0; i < positions.length; ++i) {
    const size: number = Math.abs(positions[i]!);
    if (size > reach) reach = size;
  }
  return nestedCoordinateRounding(reach);
}
