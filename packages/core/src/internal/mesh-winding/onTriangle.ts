import { edgeSide } from "./edgeSide";

/*
 * Whether the point lies on the triangle whose corners, seen from the point,
 * are `u`, `v` and `w`, edges and corners included.
 *
 * The plane test bounds the point's offset times the doubled area, and each
 * edge test the signed doubled area of the point and that edge times the
 * triangle's doubled area, all by one slack of `SURFACE_EPSILON` times the
 * doubled area, the test `builtSpaceContainsPoint` has always applied.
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
  slack: number,
): boolean {
  // The point minus corner a is -u, so its offset along the normal is -u.n.
  if (Math.abs(ux * nx + uy * ny + uz * nz) > slack) return false;
  return (
    edgeSide(ux, uy, uz, vx, vy, vz, nx, ny, nz) >= -slack &&
    edgeSide(vx, vy, vz, wx, wy, wz, nx, ny, nz) >= -slack &&
    edgeSide(wx, wy, wz, ux, uy, uz, nx, ny, nz) >= -slack
  );
}
