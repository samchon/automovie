import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPhysicalHullTriangle } from "./IPhysicalHullTriangle";

/**
 * Build a triangle through three points, normal by the right-hand rule.
 *
 * @param points The hull's points.
 * @param i The first corner.
 * @param j The second corner.
 * @param k The third corner.
 * @returns A live triangle without neighbours or filed points; collinear
 * corners give a zero normal.
 */
export function createPhysicalHullTriangle(
  points: readonly IAutoMovieVector3[],
  i: number,
  j: number,
  k: number,
): IPhysicalHullTriangle {
  const a: IAutoMovieVector3 = points[i]!;
  const b: IAutoMovieVector3 = points[j]!;
  const c: IAutoMovieVector3 = points[k]!;
  const x: number = (b.y - a.y) * (c.z - a.z) - (b.z - a.z) * (c.y - a.y);
  const y: number = (b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z);
  const z: number = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  const length: number = Math.sqrt(x * x + y * y + z * z) || 1;
  const normal: [number, number, number] = [x / length, y / length, z / length];
  return {
    corners: [i, j, k],
    normal,
    offset: normal[0] * a.x + normal[1] * a.y + normal[2] * a.z,
    neighbours: [null, null, null],
    sides: [0, 0, 0],
    outside: [],
    alive: true,
  };
}
