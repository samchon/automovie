import type {
  IAutoMovieMatrix4,
  IAutoMovieVector3,
} from "@automovie/interface";

import { completeBasis } from "./completeBasis";
import { isSubnormalScale } from "./isSubnormalScale";
import { recoverSubnormalBasis } from "./recoverSubnormalBasis";

/**
 * Split a column-major affine matrix into translation, rotation and nonnegative
 * scale.
 *
 * Scale is each basis column's length. A collapsed basis is completed from its
 * surviving directions, or takes the identity rotation when all collapse. A
 * sheared or mirrored basis gives an approximate rotation, and subnormal
 * columns can skew it.
 */
export function decompose(m: number[]): IAutoMovieMatrix4.IDecomposeResult {
  const sx: number = Math.hypot(m[0]!, m[1]!, m[2]!);
  const sy: number = Math.hypot(m[4]!, m[5]!, m[6]!);
  const sz: number = Math.hypot(m[8]!, m[9]!, m[10]!);
  const columns: (IAutoMovieVector3 | null)[] = [
    sx === 0 ? null : { x: m[0]! / sx, y: m[1]! / sx, z: m[2]! / sx },
    sy === 0 ? null : { x: m[4]! / sy, y: m[5]! / sy, z: m[6]! / sy },
    sz === 0 ? null : { x: m[8]! / sz, y: m[9]! / sz, z: m[10]! / sz },
  ];
  const [u, v, n]: IAutoMovieVector3[] = completeBasis(
    isSubnormalScale(sx) || isSubnormalScale(sy) || isSubnormalScale(sz)
      ? recoverSubnormalBasis(m, [sx, sy, sz], columns)
      : columns,
  ) as [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];

  // Rotation basis r[row][col]: column c is basis vector c.
  const r00: number = u.x;
  const r10: number = u.y;
  const r20: number = u.z;
  const r01: number = v.x;
  const r11: number = v.y;
  const r21: number = v.z;
  const r02: number = n.x;
  const r12: number = n.y;
  const r22: number = n.z;

  // three.js Quaternion.setFromRotationMatrix's Shepperd arithmetic, kept
  // instead of the shared basis reader so decomposition stays bit-identical
  // with the viewer, as compose does.
  const trace: number = r00 + r11 + r22;
  let x: number;
  let y: number;
  let z: number;
  let w: number;
  if (trace > 0) {
    const s: number = 0.5 / Math.sqrt(trace + 1);
    w = 0.25 / s;
    x = (r21 - r12) * s;
    y = (r02 - r20) * s;
    z = (r10 - r01) * s;
  } else if (r00 > r11 && r00 > r22) {
    const s: number = 2 * Math.sqrt(1 + r00 - r11 - r22);
    w = (r21 - r12) / s;
    x = 0.25 * s;
    y = (r01 + r10) / s;
    z = (r02 + r20) / s;
  } else if (r11 > r22) {
    const s: number = 2 * Math.sqrt(1 + r11 - r00 - r22);
    w = (r02 - r20) / s;
    x = (r01 + r10) / s;
    y = 0.25 * s;
    z = (r12 + r21) / s;
  } else {
    const s: number = 2 * Math.sqrt(1 + r22 - r00 - r11);
    w = (r10 - r01) / s;
    x = (r02 + r20) / s;
    y = (r12 + r21) / s;
    z = 0.25 * s;
  }
  return {
    position: { x: m[12]!, y: m[13]!, z: m[14]! },
    rotation: { x, y, z, w },
    scale: { x: sx, y: sy, z: sz },
  };
}
