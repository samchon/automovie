import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import type { ILoftSolid } from "./ILoftSolid";
import { loftProjectionError } from "./loftProjectionError";
import { measureLoftTriangle } from "./measureLoftTriangle";
import { projectLoftTriangleExact } from "./projectLoftTriangleExact";

// Products of two squared lengths then span exponents -1000 to 1000,
// leaving room for differences and sums before the binary64 limits.
const LEAST_SQUARE: number = powerOfTwo(-500);
const MOST_SQUARE: number = powerOfTwo(500);

/**
 * Project onto a prepared triangle unless its squared distance must exceed best.
 *
 * A rejected triangle returns infinity. Keep the shares for a finite
 * candidate until the caller resolves the radius and any rounded tie.
 */
export function projectLoftTriangle(
  solid: ILoftSolid,
  coeffs: Float64Array,
  k: number,
  x: number,
  y: number,
  z: number,
  limit2: number,
  best: number,
  shared: Float64Array,
): number {
  const o: number = k << 4;
  const px: number = x - coeffs[o]!;
  const py: number = y - coeffs[o + 1]!;
  const pz: number = z - coeffs[o + 2]!;
  const ux: number = coeffs[o + 3]!;
  const uy: number = coeffs[o + 4]!;
  const uz: number = coeffs[o + 5]!;
  const vx: number = coeffs[o + 6]!;
  const vy: number = coeffs[o + 7]!;
  const vz: number = coeffs[o + 8]!;
  const uu: number = coeffs[o + 9]!;
  const uv: number = coeffs[o + 10]!;
  const vv: number = coeffs[o + 11]!;
  // For weights w = (1 - s - t, s, t), the squared residual is
  // sum(w_i w_j (p - v_i) dot (p - v_j)), with v = (0, u, v).
  // Its six distinct coefficients bound it even on collapsed edges.
  const pp: number = px * px + py * py + pz * pz;
  const scale: number = pp + uu + vv;
  if (uu < LEAST_SQUARE || vv < LEAST_SQUARE || scale > MOST_SQUARE)
    return measureLoftTriangle(solid, k, x, y, z, shared, limit2);
  const pu: number = px * ux + py * uy + pz * uz;
  const pv: number = px * vx + py * vy + pz * vz;
  let maxTerm: number = 0;
  if (pu > maxTerm) maxTerm = pu;
  if (pv > maxTerm) maxTerm = pv;
  const t2u: number = 2 * pu - uu;
  if (t2u > maxTerm) maxTerm = t2u;
  const t2v: number = 2 * pv - vv;
  if (t2v > maxTerm) maxTerm = t2v;
  const tuv: number = pu + pv - uv;
  if (tuv > maxTerm) maxTerm = tuv;
  const lower: number = pp - maxTerm;
  // Three-term dots and coefficient differences cost under 16 eps of
  // scale by Cauchy-Schwarz. The face sum test and divisions can put the
  // weights at most 4 eps outside the simplex. Allow 64 eps for that
  // displacement and 48 for residual evaluation, including underflow.
  if (lower > best + (128 * Number.EPSILON * scale +
    128 * Number.MIN_VALUE))
    return Infinity;

  const area: number = coeffs[o + 12]!;
  // Each three-term dot has at most five roundings. Cauchy-Schwarz
  // bounds the error in both products and their difference by 32 eps
  // of uu * vv. For a strict radius within 16 eps of the local scale,
  // rounding a share can move the witness across the entire search ball.
  // Only the requested reach decides precision. A hint can change best.
  if (
    area <= 32 * Number.EPSILON * uu * vv ||
    (limit2 > 0 && limit2 <= 256 * Number.EPSILON * Number.EPSILON * scale)
  ) return projectLoftTriangleExact(solid, k, x, y, z, shared, false);
  const sn: number = vv * pu - uv * pv;
  const tn: number = uu * pv - uv * pu;
  let s: number;
  let t: number;
  if (area > 0 && sn >= 0 && tn >= 0 && sn + tn <= area) {
    s = sn / area;
    t = tn / area;
  } else {
    // A collapsed edge contributes its first endpoint.
    const n1: number = uu > 0 ? pu : 0;
    let e1: number;
    let d1: number;
    if (n1 <= 0) {
      e1 = 0;
      d1 = 0;
    } else if (n1 >= uu) {
      e1 = 1;
      d1 = uu - 2 * pu;
    } else {
      e1 = n1 / uu;
      if (e1 > 1) e1 = 1;
      d1 = e1 * e1 * uu - 2 * e1 * pu;
    }
    const n2: number = vv > 0 ? pv : 0;
    let e2: number;
    let d2: number;
    if (n2 <= 0) {
      e2 = 0;
      d2 = 0;
    } else if (n2 >= vv) {
      e2 = 1;
      d2 = vv - 2 * pv;
    } else {
      e2 = n2 / vv;
      if (e2 > 1) e2 = 1;
      d2 = e2 * e2 * vv - 2 * e2 * pv;
    }
    const ww: number = coeffs[o + 13]!;
    const n3: number = ww > 0 ? coeffs[o + 14]! + pv - pu : 0;
    let e3: number;
    let f3: number;
    let d3: number;
    if (n3 <= 0) {
      e3 = 0;
      f3 = 1;
      d3 = uu - 2 * pu;
    } else if (n3 >= ww) {
      e3 = 1;
      f3 = 0;
      d3 = vv - 2 * pv;
    } else {
      e3 = n3 / ww;
      if (e3 > 1) e3 = 1;
      f3 = 1 - e3;
      d3 = f3 * f3 * uu + 2 * f3 * e3 * uv + e3 * e3 * vv -
        2 * f3 * pu -
        2 * e3 * pv;
    }
    if (d1 <= d2 && d1 <= d3) {
      s = e1;
      t = 0;
    } else if (d2 <= d3) {
      s = 0;
      t = e2;
    } else {
      s = f3;
      t = e3;
    }
  }
  const qx: number = px - s * ux - t * vx;
  const qy: number = py - s * uy - t * vy;
  const qz: number = pz - s * uz - t * vz;
  const d: number = qx * qx + qy * qy + qz * qz;
  if (d < Infinity) {
    const err: number = loftProjectionError(scale, uu, uv, vv, pu, pv, s, t);
    if (
      best < Infinity &&
      d > best &&
      d - (err + (8 * Number.EPSILON * d + 8 * Number.MIN_VALUE)) > best
    ) {
      return Infinity;
    }
    shared[0] = err;
    shared[1] = s;
    shared[2] = t;
  }
  return d;
}
