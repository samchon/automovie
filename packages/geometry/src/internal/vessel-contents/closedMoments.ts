import type {
  IAutoMoviePrincipalTensorFrame,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { physicalPrincipalAxes } from "../physical-mass-properties/physicalPrincipalAxes";

/**
 * The volume, centroid and principal moments per unit mass of what a closed surface
 * encloses, whether it is convex or not.
 *
 * Each triangle makes a tetrahedron with one corner of the surface. The second moment of
 * a tetrahedron about a corner is its volume over twenty times the squares of the three
 * other corners and of their sum, which is exact. A surface without a volume has zeros.
 *
 * @param triangles Nine numbers each, outward, in metres.
 */
export function closedMoments(triangles: ArrayLike<number>): {
  readonly volume: number;
  readonly centroid: IAutoMovieVector3;
  readonly unit: IAutoMovieVector3;
  readonly inertiaRotation: IAutoMovieQuaternion;
} {
  const empty = {
    volume: 0,
    centroid: { x: 0, y: 0, z: 0 },
    unit: { x: 0, y: 0, z: 0 },
    inertiaRotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  if (triangles.length === 0) return empty;
  // Near the surface the squares keep the digits that a far origin would take.
  const ox: number = triangles[0]!;
  const oy: number = triangles[1]!;
  const oz: number = triangles[2]!;
  let volume: number = 0;
  let fx: number = 0;
  let fy: number = 0;
  let fz: number = 0;
  let xx: number = 0;
  let yy: number = 0;
  let zz: number = 0;
  let xy: number = 0;
  let xz: number = 0;
  let yz: number = 0;
  for (let at: number = 0; at < triangles.length; at += 9) {
    const ax: number = triangles[at]! - ox;
    const ay: number = triangles[at + 1]! - oy;
    const az: number = triangles[at + 2]! - oz;
    const bx: number = triangles[at + 3]! - ox;
    const by: number = triangles[at + 4]! - oy;
    const bz: number = triangles[at + 5]! - oz;
    const cx: number = triangles[at + 6]! - ox;
    const cy: number = triangles[at + 7]! - oy;
    const cz: number = triangles[at + 8]! - oz;
    const own: number =
      (ax * (by * cz - bz * cy) +
        ay * (bz * cx - bx * cz) +
        az * (bx * cy - by * cx)) /
      6;
    const sx: number = ax + bx + cx;
    const sy: number = ay + by + cy;
    const sz: number = az + bz + cz;
    volume += own;
    const w4: number = own / 4;
    fx += sx * w4;
    fy += sy * w4;
    fz += sz * w4;
    const w20: number = own / 20;
    xx += w20 * (ax * ax + bx * bx + cx * cx + sx * sx);
    yy += w20 * (ay * ay + by * by + cy * cy + sy * sy);
    zz += w20 * (az * az + bz * bz + cz * cz + sz * sz);
    xy += w20 * (ax * ay + bx * by + cx * cy + sx * sy);
    xz += w20 * (ax * az + bx * bz + cx * cz + sx * sz);
    yz += w20 * (ay * az + by * bz + cy * cz + sy * sz);
  }
  if (!(volume > 0)) return empty;
  const invVol: number = 1 / volume;
  const mx: number = fx * invVol;
  const my: number = fy * invVol;
  const mz: number = fz * invVol;
  const x: number = xx * invVol - mx * mx;
  const y: number = yy * invVol - my * my;
  const z: number = zz * invVol - mz * mz;
  const across: number = mx * my - xy * invVol;
  const along: number = mx * mz - xz * invVol;
  const up: number = my * mz - yz * invVol;
  const { moments, rotation }: IAutoMoviePrincipalTensorFrame = physicalPrincipalAxes(
    [
      [y + z, across, along],
      [across, x + z, up],
      [along, up, x + y],
    ],
  );
  return {
    volume,
    centroid: { x: ox + mx, y: oy + my, z: oz + mz },
    unit: moments,
    inertiaRotation: rotation,
  };
}
