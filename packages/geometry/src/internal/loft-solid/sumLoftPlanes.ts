import type { ILoftPlaneSums } from "./ILoftPlaneSums";

/**
 * Gather the normal equations of planes, each given by a point and its normal, seen from a
 * point.
 *
 * @param spring Weight that holds the directions which no plane decides.
 */
export function sumLoftPlanes(
  planes: Iterable<readonly number[]>, from: readonly number[], spring: number,
): ILoftPlaneSums {
  let [xx, xy, xz, yy, yz, zz, bx, by, bz] = [spring, 0, 0, spring, 0, spring, 0, 0, 0];
  for (const [px, py, pz, nx, ny, nz] of planes as Iterable<readonly [number, number, number, number, number, number]>) {
    const d: number = nx * (px - from[0]!) + ny * (py - from[1]!) + nz * (pz - from[2]!);
    xx += nx * nx;
    xy += nx * ny;
    xz += nx * nz;
    yy += ny * ny;
    yz += ny * nz;
    zz += nz * nz;
    bx += d * nx;
    by += d * ny;
    bz += d * nz;
  }
  return [xx, xy, xz, yy, yz, zz, bx, by, bz];
}
