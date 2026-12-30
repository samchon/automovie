import type {
  IAutoMovieMatrix4,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";
import { cross } from "../../vectors/vector3/cross";
import { dot } from "../../vectors/vector3/dot";
import { normalize } from "../../vectors/vector3/normalize";
import { scale } from "../../vectors/vector3/scale";
import { BASIS_ROUNDOFF } from "./BASIS_ROUNDOFF";
import { completeBasis } from "./completeBasis";
import { isSubnormalScale } from "./isSubnormalScale";
import { recoverSubnormalBasis } from "./recoverSubnormalBasis";
import { straightenBasis } from "./straightenBasis";

/**
 * Split a column-major affine matrix into translation, unit rotation and scale.
 *
 * Scale is each basis column's length, and that of X is negative where the
 * matrix mirrors, as in three.js 7817146 `src/math/Matrix4.js:1071-1123`. A
 * collapsed basis is completed from its surviving directions, or takes the
 * identity rotation when all collapse. A sheared basis has no such parts: its
 * rotation keeps the X axis and the plane of X and Y.
 *
 * @reference [three.js](https://github.com/mrdoob/three.js): the decomposition of a
 * matrix
 */
export function decompose(m: number[]): IAutoMovieMatrix4.IDecomposeResult {
  const ax: number = m[0]!, ay: number = m[1]!, az: number = m[2]!;
  const bx: number = m[4]!, by: number = m[5]!, bz: number = m[6]!;
  const cx: number = m[8]!, cy: number = m[9]!, cz: number = m[10]!;
  const sx: number = hypotBinary64(ax, ay, az);
  const sy: number = hypotBinary64(bx, by, bz);
  const sz: number = hypotBinary64(cx, cy, cz);
  const weak: boolean =
    isSubnormalScale(sx) || isSubnormalScale(sy) || isSubnormalScale(sz);

  // A full TRS basis needs only its three normalized columns and handedness.
  // Keep these in scalars so the ordinary path allocates only its result.
  let r00: number = sx === 0 ? 0 : ax / sx;
  let r10: number = sx === 0 ? 0 : ay / sx;
  let r20: number = sx === 0 ? 0 : az / sx;
  let r01: number = sy === 0 ? 0 : bx / sy;
  let r11: number = sy === 0 ? 0 : by / sy;
  let r21: number = sy === 0 ? 0 : bz / sy;
  let r02: number = sz === 0 ? 0 : cx / sz;
  let r12: number = sz === 0 ? 0 : cy / sz;
  let r22: number = sz === 0 ? 0 : cz / sz;
  let mirrored: boolean;
  if (
    !weak && sx > 0 && sy > 0 && sz > 0 &&
    Math.abs(r00 * r01 + r10 * r11 + r20 * r21) <= BASIS_ROUNDOFF &&
    Math.abs(r01 * r02 + r11 * r12 + r21 * r22) <= BASIS_ROUNDOFF &&
    Math.abs(r02 * r00 + r12 * r10 + r22 * r20) <= BASIS_ROUNDOFF &&
    Math.abs(hypotBinary64(r00, r10, r20) - 1) <= BASIS_ROUNDOFF &&
    Math.abs(hypotBinary64(r01, r11, r21) - 1) <= BASIS_ROUNDOFF &&
    Math.abs(hypotBinary64(r02, r12, r22) - 1) <= BASIS_ROUNDOFF
  ) {
    mirrored =
      (r10 * r21 - r20 * r11) * r02 +
      (r20 * r01 - r00 * r21) * r12 +
      (r00 * r11 - r10 * r01) * r22 < 0;
    if (mirrored) {
      r00 = -r00;
      r10 = -r10;
      r20 = -r20;
    }
  } else {
    // An overflowing length still leaves a representable direction.
    const columns: (IAutoMovieVector3 | null)[] = [
      sx === 0 ? null : sx === Infinity ? normalize({ x: ax, y: ay, z: az }) : { x: r00, y: r10, z: r20 },
      sy === 0 ? null : sy === Infinity ? normalize({ x: bx, y: by, z: bz }) : { x: r01, y: r11, z: r21 },
      sz === 0 ? null : sz === Infinity ? normalize({ x: cx, y: cy, z: cz }) : { x: r02, y: r12, z: r22 },
    ];
    const completed: IAutoMovieVector3[] = completeBasis(
      weak ? recoverSubnormalBasis(m, [sx, sy, sz], columns) : columns,
    );
    mirrored = dot(cross(completed[0]!, completed[1]!), completed[2]!) < 0;
    const basis: readonly IAutoMovieVector3[] = straightenBasis(
      mirrored
        ? [scale(completed[0]!, -1), completed[1]!, completed[2]!]
        : completed,
    );
    ({ x: r00, y: r10, z: r20 } = basis[0]!);
    ({ x: r01, y: r11, z: r21 } = basis[1]!);
    ({ x: r02, y: r12, z: r22 } = basis[2]!);
  }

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
    scale: { x: mirrored ? -sx : sx, y: sy, z: sz },
  };
}
