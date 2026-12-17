import { pointLineSquaredDistance } from "./pointLineSquaredDistance";

/**
 * Squared distance from the point `x[0..2]` to the triangle `x[3..11]`.
 *
 * Port of IPC Toolkit `point_triangle_distance_type` and the point, line and
 * plane distances it selects (MIT, commit
 * 3a040dd2062cdbf06ca916b76843f6bc2ccd7c22, `src/ipc/distance/
 * distance_type.cpp` and `point_triangle.cpp`). Edge k runs from corner k to
 * corner k + 1. The point projects inside edge k on its outer side, or onto
 * a corner both of whose edges it passes, or else onto the plane.
 */
export function pointTriangleSquaredDistance(x: ArrayLike<number>): number {
  const ux: number = x[6]! - x[3]!;
  const uy: number = x[7]! - x[4]!;
  const uz: number = x[8]! - x[5]!;
  const vx: number = x[9]! - x[3]!;
  const vy: number = x[10]! - x[4]!;
  const vz: number = x[11]! - x[5]!;
  const nx: number = uy * vz - uz * vy;
  const ny: number = uz * vx - ux * vz;
  const nz: number = ux * vy - uy * vx;
  let first: number = 0;
  let second: number = 0;
  let third: number = 0;
  for (let k: number = 0; k < 3; ++k) {
    const s: number = 3 + 3 * k;
    const t: number = 3 + 3 * ((k + 1) % 3);
    const ex: number = x[t]! - x[s]!;
    const ey: number = x[t + 1]! - x[s + 1]!;
    const ez: number = x[t + 2]! - x[s + 2]!;
    const dx: number = x[0]! - x[s]!;
    const dy: number = x[1]! - x[s + 1]!;
    const dz: number = x[2]! - x[s + 2]!;
    // e × n points out of the triangle across edge k.
    const ox: number = ey * nz - ez * ny;
    const oy: number = ez * nx - ex * nz;
    const oz: number = ex * ny - ey * nx;
    const a: number = ex * ex + ey * ey + ez * ez;
    const c: number = ox * ox + oy * oy + oz * oz;
    const along: number = a > 0 ? (ex * dx + ey * dy + ez * dz) / a : 0;
    const off: number = c > 0 ? (ox * dx + oy * dy + oz * dz) / c : 0;
    if (along > 0 && along < 1 && off >= 0)
      return pointLineSquaredDistance(x, 0, s, t);
    if (k === 0) first = along;
    else if (k === 1) second = along;
    else third = along;
  }
  let corner: number = -1;
  if (first <= 0 && third >= 1) corner = 3;
  else if (second <= 0 && first >= 1) corner = 6;
  else if (third <= 0 && second >= 1) corner = 9;
  if (corner >= 0) {
    const dx: number = x[0]! - x[corner]!;
    const dy: number = x[1]! - x[corner + 1]!;
    const dz: number = x[2]! - x[corner + 2]!;
    return dx * dx + dy * dy + dz * dz;
  }
  const height: number = (x[0]! -
    x[3]!) * nx +
    (x[1]! -
    x[4]!) * ny +
    (x[2]! -
    x[5]!) * nz;
  return height * height / (nx * nx + ny * ny + nz * nz);
}
