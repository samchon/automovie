import {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Build a column-major affine matrix that scales, rotates and then translates
 * a point.
 *
 * Supply a unit rotation quaternion. Scale is per source axis, and a zero
 * factor collapses its basis column. Translation is in the destination
 * frame.
 */
export function compose(
  t: IAutoMovieVector3,
  r: IAutoMovieQuaternion,
  s: IAutoMovieVector3,
): number[] {
  const x2: number = r.x + r.x;
  const y2: number = r.y + r.y;
  const z2: number = r.z + r.z;
  const xx: number = r.x * x2;
  const xy: number = r.x * y2;
  const xz: number = r.x * z2;
  const yy: number = r.y * y2;
  const yz: number = r.y * z2;
  const zz: number = r.z * z2;
  const wx: number = r.w * x2;
  const wy: number = r.w * y2;
  const wz: number = r.w * z2;
  return [
    (1 - (yy + zz)) * s.x,
    (xy + wz) * s.x,
    (xz - wy) * s.x,
    0,
    (xy - wz) * s.y,
    (1 - (xx + zz)) * s.y,
    (yz + wx) * s.y,
    0,
    (xz + wy) * s.z,
    (yz - wx) * s.z,
    (1 - (xx + yy)) * s.z,
    0,
    t.x,
    t.y,
    t.z,
    1,
  ];
}
