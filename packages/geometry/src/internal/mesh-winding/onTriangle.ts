import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { edgeSide } from "./edgeSide";

/**
 * Whether a point lies on a triangle, edges and corners included, within
 * `rounding` metres of its plane and beyond its edges.
 *
 * The corners `u`, `v` and `w` are seen from the point. The plane test is the
 * point's offset times the doubled area, and each edge test the offset beyond
 * that edge times its length and the doubled area, so one distance decides all
 * four at any size.
 */
export function onTriangle(
  ux: number,
  uy: number,
  uz: number,
  vx: number,
  vy: number,
  vz: number,
  wx: number,
  wy: number,
  wz: number,
  nx: number,
  ny: number,
  nz: number,
  rounding: number,
): boolean {
  const slack: number = rounding * hypotBinary64(nx, ny, nz);
  // The point minus corner a is -u, so its offset along the normal is -u.n.
  if (Math.abs(ux * nx + uy * ny + uz * nz) > slack) return false;
  // Since `slack >= 0` and edge lengths are nonnegative, any nonnegative
  // `edgeSide` satisfies `side >= -slack * edgeLength` without computing a norm.
  const s0: number = edgeSide(ux, uy, uz, vx, vy, vz, nx, ny, nz);
  if (s0 < 0 && s0 < -slack * hypotBinary64(vx - ux, vy - uy, vz - uz))
    return false;
  const s1: number = edgeSide(vx, vy, vz, wx, wy, wz, nx, ny, nz);
  if (s1 < 0 && s1 < -slack * hypotBinary64(wx - vx, wy - vy, wz - vz))
    return false;
  const s2: number = edgeSide(wx, wy, wz, ux, uy, uz, nx, ny, nz);
  return s2 >= 0 || s2 >= -slack * hypotBinary64(ux - wx, uy - wy, uz - wz);
}
