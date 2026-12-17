import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IEdge as ISteerAutoMovieCrowdGeometryEdge } from "./IEdge";

/**
 * A convex polygon's edges that have a length, each with its outward normal,
 * turned away from the centroid.
 */
export function edgesOf(
  corners: readonly IAutoMovieVector3[],
): ISteerAutoMovieCrowdGeometryEdge[] {
  const m: number = corners.length;
  const cx: number =
    corners.reduce((s: number, c: IAutoMovieVector3): number => s + c.x, 0) /
    m;
  const cz: number =
    corners.reduce((s: number, c: IAutoMovieVector3): number => s + c.z, 0) /
    m;
  const edges: ISteerAutoMovieCrowdGeometryEdge[] = [];
  for (let e: number = 0; e < m; ++e) {
    const a: IAutoMovieVector3 = corners[e]!;
    const b: IAutoMovieVector3 = corners[(e + 1) % m]!;
    const length: number = Math.hypot(b.x - a.x, b.z - a.z);
    if (length < 1e-12) continue;
    let nx: number = (b.z - a.z) / length;
    let nz: number = -(b.x - a.x) / length;
    if ((a.x - cx) * nx + (a.z - cz) * nz < 0) {
      nx = -nx;
      nz = -nz;
    }
    edges.push({
      x: a.x,
      z: a.z,
      dx: b.x - a.x,
      dz: b.z - a.z,
      length,
      nx,
      nz,
    });
  }
  return edges;
}
