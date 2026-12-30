import type { IAutoMovieQuaternion } from "@automovie/interface";

import { ceilLog2Binary64 } from "../binary64/binary64Operations/ceilLog2Binary64";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { nearestRotation } from "./nearestRotation";
import { normalize } from "./quaternion";

const SPLITTER: number = powerOfTwo(27) + 1;

/**
 * Weighted chordal L2 mean on `SO(3)`: computes the unique closest proper
 * rotation `R_bar = U diag(1, 1, det(U V^T)) V^T` to `M = sum(w_i R_i)` in
 * binary64, returning `null` if total weight is non-positive or `M` has an
 * ambiguous/singular projection onto `SO(3)`.
 *
 * Uses Neumaier compensated accumulation on the fast path and falls back to
 * exact Shewchuk expansion summation (`twoProduct` + `growExpansion`) whenever
 * significant cancellation leaves `max |M_ij|` near rounding scale of total weight.
 *
 * @reference [GNM](https://github.com/google/GNM): the chordal mean of rotations,
 * following Moakher (2002)
 */
export function averageRotationsChordal(
  rotations: readonly IAutoMovieQuaternion[],
  weights?: readonly number[],
): IAutoMovieQuaternion | null {
  const count: number = rotations.length;
  if (count === 0) return null;
  if (weights !== undefined && weights.length !== count) return null;

  let maxWeight: number = 0;
  for (let i: number = 0; i < count; ++i) {
    const w: number = weights === undefined ? 1 : weights[i]!;
    if (w < 0) return null;
    if (w > maxWeight) maxWeight = w;
  }
  if (maxWeight <= 0) return null;

  const exp: number = -ceilLog2Binary64(maxWeight);
  const halfExp: number = Math.trunc(exp / 2);
  const wScaleA: number = powerOfTwo(halfExp);
  const wScaleB: number = powerOfTwo(exp - halfExp);

  const sum: Float64Array = new Float64Array(9);
  const comp: Float64Array = new Float64Array(9);
  // The cancellation pass must use the very same normalized rotations.
  const active: IAutoMovieQuaternion[] = [];
  let totalWeight: number = 0;
  const addNeumaier = (idx: number, x: number): void => {
    const s: number = sum[idx]!;
    const t: number = s + x;
    comp[idx] =
      comp[idx]! + (Math.abs(s) >= Math.abs(x) ? s - t + x : x - t + s);
    sum[idx] = t;
  };
  for (let i: number = 0; i < count; ++i) {
    const rawW: number = weights === undefined ? 1 : weights[i]!;
    if (rawW === 0) continue;
    // Exact power-of-two weight scaling preserves exact cancellations without division rounding.
    const w: number = rawW * wScaleA * wScaleB;
    totalWeight += w;
    const q: IAutoMovieQuaternion = normalize(rotations[i]!);
    active.push(q);
    const xx = q.x * q.x, yy = q.y * q.y, zz = q.z * q.z;
    const xy = q.x * q.y, xz = q.x * q.z, yz = q.y * q.z;
    const wx = q.w * q.x, wy = q.w * q.y, wz = q.w * q.z;
    addNeumaier(0, w * (1 - 2 * (yy + zz)));
    addNeumaier(1, w * (2 * (xy - wz)));
    addNeumaier(2, w * (2 * (xz + wy)));
    addNeumaier(3, w * (2 * (xy + wz)));
    addNeumaier(4, w * (1 - 2 * (xx + zz)));
    addNeumaier(5, w * (2 * (yz - wx)));
    addNeumaier(6, w * (2 * (xz - wy)));
    addNeumaier(7, w * (2 * (yz + wx)));
    addNeumaier(8, w * (1 - 2 * (xx + yy)));
  }
  const M: Float64Array = new Float64Array(9);
  let maxEntry: number = 0;
  for (let k: number = 0; k < 9; ++k) {
    const val: number = sum[k]! + comp[k]!;
    M[k] = val;
    const abs: number = Math.abs(val);
    if (abs > maxEntry) maxEntry = abs;
  }
  // When cancellation leaves M near rounding scale of totalWeight, recompute M with exact
  // Shewchuk expansion summation so lost small addends cancel cleanly while genuine tiny surpluses survive.
  if (maxEntry <= 256 * Number.EPSILON * totalWeight) {
    const exps: number[][] = Array.from({ length: 9 }, () => []);
    let cursor: number = 0;
    for (let i: number = 0; i < count; ++i) {
      const rawW: number = weights === undefined ? 1 : weights[i]!;
      if (rawW === 0) continue;
      const w: number = rawW * wScaleA * wScaleB;
      const q: IAutoMovieQuaternion = active[cursor++]!;
      const xx = q.x * q.x, yy = q.y * q.y, zz = q.z * q.z;
      const xy = q.x * q.y, xz = q.x * q.z, yz = q.y * q.z;
      const wx = q.w * q.x, wy = q.w * q.y, wz = q.w * q.z;
      const r: readonly [number, number, number, number, number, number, number, number, number] = [
        1 - 2 * (yy + zz),
        2 * (xy - wz),
        2 * (xz + wy),
        2 * (xy + wz),
        1 - 2 * (xx + zz),
        2 * (yz - wx),
        2 * (xz - wy),
        2 * (yz + wx),
        1 - 2 * (xx + yy),
      ];
      for (let k: number = 0; k < 9; ++k)
        addExactProduct(exps[k]!, w, r[k]!);
    }
    maxEntry = 0;
    for (let k: number = 0; k < 9; ++k) {
      const exactVal: number = sumExpansion(exps[k]!);
      M[k] = exactVal;
      const abs: number = Math.abs(exactVal);
      if (abs > maxEntry) maxEntry = abs;
    }
    if (maxEntry <= 2 * Number.EPSILON * totalWeight) return null;
  }
  if (maxEntry === 0) return null;
  for (let k: number = 0; k < 9; ++k) M[k] = M[k]! / maxEntry;
  return nearestRotation(M);
}

/** Exact Dekker/Veltkamp `twoProduct(a, b)` accumulated into a Shewchuk non-overlapping expansion. */
function addExactProduct(exp: number[], a: number, b: number): void {
  if (a === 0 || b === 0) return;
  const p: number = a * b;
  const ca: number = SPLITTER * a;
  const aHi: number = ca - (ca - a);
  const aLo: number = a - aHi;
  const cb: number = SPLITTER * b;
  const bHi: number = cb - (cb - b);
  const bLo: number = b - bHi;
  const err: number =
    ((aHi * bHi - p) + aHi * bLo + aLo * bHi) + aLo * bLo;
  if (err !== 0) growExpansion(exp, err);
  if (p !== 0) growExpansion(exp, p);
}

function growExpansion(exp: number[], b: number): void {
  let q: number = b;
  let out: number = 0;
  for (let i: number = 0; i < exp.length; ++i) {
    const e: number = exp[i]!;
    const sum: number = q + e;
    const bv: number = sum - q;
    const err: number = (q - (sum - bv)) + (e - bv);
    q = sum;
    if (err !== 0) exp[out++] = err;
  }
  if (q !== 0) exp[out++] = q;
  exp.length = out;
}

function sumExpansion(exp: readonly number[]): number {
  let total: number = 0;
  for (let i: number = 0; i < exp.length; ++i) total += exp[i]!;
  return total;
}
