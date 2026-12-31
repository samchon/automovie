import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { ceilLog2Binary64 } from "../../binary64/binary64Operations/ceilLog2Binary64";
import { powerOfTwo } from "../../binary64/binary64Operations/powerOfTwo";
import { NESTED_COORDINATE_OPERATIONS } from "../../scalar-arithmetic/NESTED_COORDINATE_OPERATIONS";
import { roundingBound } from "../../scalar-arithmetic/roundingBound";

const SAFE_LOW: number = powerOfTwo(-250);
const SAFE_HIGH: number = powerOfTwo(250);
const DET_OPS: number = 3 * NESTED_COORDINATE_OPERATIONS + 7;

/**
 * Prepare Cramer's rule for several right-hand sides. Null when the determinant is no
 * greater than its own rounding.
 *
 * Each term multiplies three nested coordinates by two products and passes a
 * difference and two sums.
 */
export function prepareSolve3(
  c0: Readonly<AutoMovieVector3Tuple>,
  c1: Readonly<AutoMovieVector3Tuple>,
  c2: Readonly<AutoMovieVector3Tuple>,
): ((b: Readonly<AutoMovieVector3Tuple>) => AutoMovieVector3Tuple) | null {
  const c0x: number = c0[0];
  const c0y: number = c0[1];
  const c0z: number = c0[2];
  const c1x: number = c1[0];
  const c1y: number = c1[1];
  const c1z: number = c1[2];
  const c2x: number = c2[0];
  const c2y: number = c2[1];
  const c2z: number = c2[2];

  const r0: number = Math.max(Math.abs(c0x), Math.abs(c1x), Math.abs(c2x));
  const r1: number = Math.max(Math.abs(c0y), Math.abs(c1y), Math.abs(c2y));
  const r2: number = Math.max(Math.abs(c0z), Math.abs(c1z), Math.abs(c2z));
  if (r0 === 0 || r1 === 0 || r2 === 0) return null;

  if (
    r0 > SAFE_LOW && r0 < SAFE_HIGH &&
    r1 > SAFE_LOW && r1 < SAFE_HIGH &&
    r2 > SAFE_LOW && r2 < SAFE_HIGH
  ) {
    const m0x: number = c1y * c2z - c1z * c2y;
    const m0y: number = c1z * c2x - c1x * c2z;
    const m0z: number = c1x * c2y - c1y * c2x;
    const det: number = c0x * m0x + c0y * m0y + c0z * m0z;
    const n0Sq: number = c0x * c0x + c0y * c0y + c0z * c0z;
    const n1Sq: number = c1x * c1x + c1y * c1y + c1z * c1z;
    const n2Sq: number = c2x * c2x + c2y * c2y + c2z * c2z;
    const prodSq: number = n0Sq * n1Sq * n2Sq;
    const size: number =
      prodSq > 1e-280 && prodSq < 1e280
        ? Math.sqrt(prodSq)
        : Math.sqrt(n0Sq) * Math.sqrt(n1Sq) * Math.sqrt(n2Sq);
    if ((det < 0 ? -det : det) <= roundingBound(DET_OPS, size)) return null;

    // Precompute all three cofactor rows so each solve needs only three dot products.
    const m1x: number = c2y * c0z - c2z * c0y;
    const m1y: number = c2z * c0x - c2x * c0z;
    const m1z: number = c2x * c0y - c2y * c0x;
    const m2x: number = c0y * c1z - c0z * c1y;
    const m2y: number = c0z * c1x - c0x * c1z;
    const m2z: number = c0x * c1y - c0y * c1x;
    return (b: Readonly<AutoMovieVector3Tuple>): AutoMovieVector3Tuple => {
      const bx: number = b[0];
      const by: number = b[1];
      const bz: number = b[2];
      return [
        scaledLinear3(bx, m0x, by, m0y, bz, m0z, det),
        scaledLinear3(bx, m1x, by, m1y, bz, m1z, det),
        scaledLinear3(bx, m2x, by, m2y, bz, m2z, det),
      ];
    };
  }

  let sr0: readonly [number, number] = scalePair(r0);
  let sr1: readonly [number, number] = scalePair(r1);
  let sr2: readonly [number, number] = scalePair(r2);
  let a0x: number = c0x * sr0[0] * sr0[1];
  let a0y: number = c0y * sr1[0] * sr1[1];
  let a0z: number = c0z * sr2[0] * sr2[1];
  let a1x: number = c1x * sr0[0] * sr0[1];
  let a1y: number = c1y * sr1[0] * sr1[1];
  let a1z: number = c1z * sr2[0] * sr2[1];
  let a2x: number = c2x * sr0[0] * sr0[1];
  let a2y: number = c2y * sr1[0] * sr1[1];
  let a2z: number = c2z * sr2[0] * sr2[1];
  const col0: number = Math.max(Math.abs(a0x), Math.abs(a0y), Math.abs(a0z));
  const col1: number = Math.max(Math.abs(a1x), Math.abs(a1y), Math.abs(a1z));
  const col2: number = Math.max(Math.abs(a2x), Math.abs(a2y), Math.abs(a2z));
  let sc0: readonly [number, number];
  let sc1: readonly [number, number];
  let sc2: readonly [number, number];
  if (col0 < SAFE_LOW || col1 < SAFE_LOW || col2 < SAFE_LOW) {
    const oc0: number = Math.max(Math.abs(c0x), Math.abs(c0y), Math.abs(c0z));
    const oc1: number = Math.max(Math.abs(c1x), Math.abs(c1y), Math.abs(c1z));
    const oc2: number = Math.max(Math.abs(c2x), Math.abs(c2y), Math.abs(c2z));
    if (oc0 === 0 || oc1 === 0 || oc2 === 0) return null;
    sc0 = scalePair(oc0);
    sc1 = scalePair(oc1);
    sc2 = scalePair(oc2);
    a0x = c0x * sc0[0] * sc0[1];
    a0y = c0y * sc0[0] * sc0[1];
    a0z = c0z * sc0[0] * sc0[1];
    a1x = c1x * sc1[0] * sc1[1];
    a1y = c1y * sc1[0] * sc1[1];
    a1z = c1z * sc1[0] * sc1[1];
    a2x = c2x * sc2[0] * sc2[1];
    a2y = c2y * sc2[0] * sc2[1];
    a2z = c2z * sc2[0] * sc2[1];
    const nr0: number = Math.max(Math.abs(a0x), Math.abs(a1x), Math.abs(a2x));
    const nr1: number = Math.max(Math.abs(a0y), Math.abs(a1y), Math.abs(a2y));
    const nr2: number = Math.max(Math.abs(a0z), Math.abs(a1z), Math.abs(a2z));
    if (nr0 === 0 || nr1 === 0 || nr2 === 0) return null;
    sr0 = scalePair(nr0);
    sr1 = scalePair(nr1);
    sr2 = scalePair(nr2);
    a0x = a0x * sr0[0] * sr0[1];
    a0y = a0y * sr1[0] * sr1[1];
    a0z = a0z * sr2[0] * sr2[1];
    a1x = a1x * sr0[0] * sr0[1];
    a1y = a1y * sr1[0] * sr1[1];
    a1z = a1z * sr2[0] * sr2[1];
    a2x = a2x * sr0[0] * sr0[1];
    a2y = a2y * sr1[0] * sr1[1];
    a2z = a2z * sr2[0] * sr2[1];
  } else {
    sc0 = scalePair(col0);
    sc1 = scalePair(col1);
    sc2 = scalePair(col2);
    a0x = a0x * sc0[0] * sc0[1];
    a0y = a0y * sc0[0] * sc0[1];
    a0z = a0z * sc0[0] * sc0[1];
    a1x = a1x * sc1[0] * sc1[1];
    a1y = a1y * sc1[0] * sc1[1];
    a1z = a1z * sc1[0] * sc1[1];
    a2x = a2x * sc2[0] * sc2[1];
    a2y = a2y * sc2[0] * sc2[1];
    a2z = a2z * sc2[0] * sc2[1];
  }
  const m0x: number = a1y * a2z - a1z * a2y;
  const m0y: number = a1z * a2x - a1x * a2z;
  const m0z: number = a1x * a2y - a1y * a2x;
  const det: number = a0x * m0x + a0y * m0y + a0z * m0z;
  const n0Sq: number = a0x * a0x + a0y * a0y + a0z * a0z;
  const n1Sq: number = a1x * a1x + a1y * a1y + a1z * a1z;
  const n2Sq: number = a2x * a2x + a2y * a2y + a2z * a2z;
  const size: number = Math.sqrt(n0Sq * n1Sq * n2Sq);
  if ((det < 0 ? -det : det) <= roundingBound(DET_OPS, size)) return null;
  const m1x: number = a2y * a0z - a2z * a0y;
  const m1y: number = a2z * a0x - a2x * a0z;
  const m1z: number = a2x * a0y - a2y * a0x;
  const m2x: number = a0y * a1z - a0z * a1y;
  const m2y: number = a0z * a1x - a0x * a1z;
  const m2z: number = a0x * a1y - a0y * a1x;
  const [sr0a, sr0b] = sr0;
  const [sr1a, sr1b] = sr1;
  const [sr2a, sr2b] = sr2;
  const [sc0a, sc0b] = sc0;
  const [sc1a, sc1b] = sc1;
  const [sc2a, sc2b] = sc2;
  return (b: Readonly<AutoMovieVector3Tuple>): AutoMovieVector3Tuple => {
    const bx: number = b[0] * sr0a * sr0b;
    const by: number = b[1] * sr1a * sr1b;
    const bz: number = b[2] * sr2a * sr2b;
    return [
      ((bx * m0x + by * m0y + bz * m0z) / det) * sc0a * sc0b,
      ((bx * m1x + by * m1y + bz * m1z) / det) * sc1a * sc1b,
      ((bx * m2x + by * m2y + bz * m2z) / det) * sc2a * sc2b,
    ];
  };
}

function scalePair(maxAbs: number): readonly [number, number] {
  const e: number = -ceilLog2Binary64(maxAbs);
  const half: number = Math.trunc(e / 2);
  return [powerOfTwo(half), powerOfTwo(e - half)];
}

/**
 * Evaluate `(r0 * c0 + r1 * c1 + r2 * c2) / det` scaling only the active terms
 * of this output component so an extreme coordinate in one row never underflows
 * an independent small coordinate in another.
 */
function scaledLinear3(
  r0: number,
  c0: number,
  r1: number,
  c1: number,
  r2: number,
  c2: number,
  det: number,
): number {
  const a0: number = r0 === 0 || c0 === 0 ? 0 : Math.abs(r0);
  const a1: number = r1 === 0 || c1 === 0 ? 0 : Math.abs(r1);
  const a2: number = r2 === 0 || c2 === 0 ? 0 : Math.abs(r2);
  const maxActive: number = Math.max(a0, a1, a2);
  if (maxActive === 0) return 0;
  if (maxActive > SAFE_LOW && maxActive < SAFE_HIGH)
    return (r0 * c0 + r1 * c1 + r2 * c2) / det;
  const e: number = -ceilLog2Binary64(maxActive);
  const half: number = Math.trunc(e / 2);
  const rem: number = e - half;
  const sA: number = powerOfTwo(half);
  const sB: number = powerOfTwo(rem);
  const invA: number = powerOfTwo(-half);
  const invB: number = powerOfTwo(-rem);
  const t0: number = a0 === 0 ? 0 : (r0 * sA * sB) * c0;
  const t1: number = a1 === 0 ? 0 : (r1 * sA * sB) * c1;
  const t2: number = a2 === 0 ? 0 : (r2 * sA * sB) * c2;
  return ((t0 + t1 + t2) / det) * invA * invB;
}
