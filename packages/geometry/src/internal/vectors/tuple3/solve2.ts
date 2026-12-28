import { ceilLog2Binary64 } from "../../binary64/binary64Operations/ceilLog2Binary64";
import { powerOfTwo } from "../../binary64/binary64Operations/powerOfTwo";
import { NESTED_COORDINATE_OPERATIONS } from "../../scalar-arithmetic/NESTED_COORDINATE_OPERATIONS";
import { roundingBound } from "../../scalar-arithmetic/roundingBound";

const SAFE_LOW: number = powerOfTwo(-250);
const SAFE_HIGH: number = powerOfTwo(250);
const ENTRY_OPS: number = 2 * (2 * NESTED_COORDINATE_OPERATIONS + 3) + 3;

/**
 * Cramer's rule on [[a, b], [c, d]] x = r. Null when the determinant is no
 * greater than its own rounding.
 *
 * Each entry may be a dot product of two vectors of nested coordinates: both
 * factors, one product and two sums. The determinant multiplies two entries and
 * subtracts.
 */
export function solve2(
  a: number,
  b: number,
  c: number,
  d: number,
  r: readonly [number, number],
): [number, number] | null {
  const row0: number = Math.max(Math.abs(a), Math.abs(b));
  const row1: number = Math.max(Math.abs(c), Math.abs(d));
  if (row0 === 0 || row1 === 0) return null;
  if (row0 > SAFE_LOW && row0 < SAFE_HIGH && row1 > SAFE_LOW && row1 < SAFE_HIGH) {
    const ad: number = a * d;
    const bc: number = b * c;
    const det: number = ad - bc;
    const size: number = Math.abs(ad) + Math.abs(bc);
    if (Math.abs(det) <= roundingBound(ENTRY_OPS, size)) return null;
    return [
      scaledLinear2(r[0], d, r[1], -b, det),
      scaledLinear2(r[1], a, r[0], -c, det),
    ];
  }
  const [sr0a, sr0b] = scalePair(row0);
  const [sr1a, sr1b] = scalePair(row1);
  let sa: number = a * sr0a * sr0b;
  let sb: number = b * sr0a * sr0b;
  let sc: number = c * sr1a * sr1b;
  let sd: number = d * sr1a * sr1b;
  const c0: number = Math.max(Math.abs(sa), Math.abs(sc));
  const c1: number = Math.max(Math.abs(sb), Math.abs(sd));
  let sc0a: number = 1;
  let sc0b: number = 1;
  let sc1a: number = 1;
  let sc1b: number = 1;
  let sr0: readonly [number, number] = [sr0a, sr0b];
  let sr1: readonly [number, number] = [sr1a, sr1b];
  if (c0 === 0 || c1 === 0 || c0 < SAFE_LOW || c1 < SAFE_LOW) {
    // Fallback to column-first equilibration when row-first scaling underflows a column.
    const origC0: number = Math.max(Math.abs(a), Math.abs(c));
    const origC1: number = Math.max(Math.abs(b), Math.abs(d));
    if (origC0 === 0 || origC1 === 0) return null;
    [sc0a, sc0b] = scalePair(origC0);
    [sc1a, sc1b] = scalePair(origC1);
    sa = a * sc0a * sc0b;
    sb = b * sc1a * sc1b;
    sc = c * sc0a * sc0b;
    sd = d * sc1a * sc1b;
    const r0: number = Math.max(Math.abs(sa), Math.abs(sb));
    const r1: number = Math.max(Math.abs(sc), Math.abs(sd));
    if (r0 === 0 || r1 === 0) return null;
    sr0 = scalePair(r0);
    sr1 = scalePair(r1);
    sa = sa * sr0[0] * sr0[1];
    sb = sb * sr0[0] * sr0[1];
    sc = sc * sr1[0] * sr1[1];
    sd = sd * sr1[0] * sr1[1];
  } else {
    [sc0a, sc0b] = scalePair(c0);
    [sc1a, sc1b] = scalePair(c1);
    sa = sa * sc0a * sc0b;
    sb = sb * sc1a * sc1b;
    sc = sc * sc0a * sc0b;
    sd = sd * sc1a * sc1b;
  }
  const ad: number = sa * sd;
  const bc: number = sb * sc;
  const det: number = ad - bc;
  const size: number = Math.abs(ad) + Math.abs(bc);
  if (Math.abs(det) <= roundingBound(ENTRY_OPS, size)) return null;
  const r0s: number = r[0] * sr0[0] * sr0[1];
  const r1s: number = r[1] * sr1[0] * sr1[1];
  const x0: number = ((r0s * sd - sb * r1s) / det) * sc0a * sc0b;
  const x1: number = ((sa * r1s - sc * r0s) / det) * sc1a * sc1b;
  return [x0, x1];
}

function scalePair(maxAbs: number): readonly [number, number] {
  const e: number = -ceilLog2Binary64(maxAbs);
  const half: number = Math.trunc(e / 2);
  return [powerOfTwo(half), powerOfTwo(e - half)];
}

/**
 * Evaluate `(r0 * c0 + r1 * c1) / det` scaling only the active terms of this
 * output component so a huge unrelated coordinate cannot underflow a small one.
 */
function scaledLinear2(
  r0: number,
  c0: number,
  r1: number,
  c1: number,
  det: number,
): number {
  const a0: number = r0 === 0 || c0 === 0 ? 0 : Math.abs(r0);
  const a1: number = r1 === 0 || c1 === 0 ? 0 : Math.abs(r1);
  const maxActive: number = Math.max(a0, a1);
  if (maxActive === 0) return 0;
  if (maxActive > SAFE_LOW && maxActive < SAFE_HIGH)
    return (r0 * c0 + r1 * c1) / det;
  const e: number = -ceilLog2Binary64(maxActive);
  const half: number = Math.trunc(e / 2);
  const rem: number = e - half;
  const sA: number = powerOfTwo(half);
  const sB: number = powerOfTwo(rem);
  const invA: number = powerOfTwo(-half);
  const invB: number = powerOfTwo(-rem);
  const t0: number = a0 === 0 ? 0 : (r0 * sA * sB) * c0;
  const t1: number = a1 === 0 ? 0 : (r1 * sA * sB) * c1;
  return ((t0 + t1) / det) * invA * invB;
}
