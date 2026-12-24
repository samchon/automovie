import { coshBinary64 } from "../binary64/binary64Operations/coshBinary64";
import { sinhBinary64 } from "../binary64/binary64Operations/sinhBinary64";
import { periodicWidth } from "../scalar-arithmetic/scalarArithmetic";
import type { ISolveScratch } from "./ISolveScratch";
import { TENSION_CUBIC_BELOW } from "./TENSION_CUBIC_BELOW";
import { eliminateTensionSystem } from "./eliminateTensionSystem";

/**
 * Solve the knots' second derivatives at one tension.
 *
 * Ends are natural, or cyclic for a period by the Sherman-Morrison
 * correction (Press et al., Numerical Recipes, section 2.7). `scratch` holds
 * the sub-, main and super-diagonal and right side from 0, n, 2n and 3n,
 * elimination work from 4n and 5n, and the correction column from 6n.
 */
export function solveTensionSecondDerivatives(
  xs: ArrayLike<number>,
  ys: ArrayLike<number>,
  n: number,
  period: number,
  tension: number,
  m: { [index: number]: number },
  scratch: ISolveScratch,
): void {
  const segments: number = period === 0 ? n - 1 : n;
  // knot i's row joins segments i - 1 and i
  const first: number = period === 0 ? 1 : 0;
  const count: number = period === 0 ? n - 2 : n;
  const isCubic: boolean = tension < TENSION_CUBIC_BELOW;
  const t2: number = tension * tension;
  const tSinh: number = isCubic ? 0 : tension * sinhBinary64(tension);
  const ownFactor: number = isCubic
    ? 0
    : coshBinary64(tension) / tSinh - 1 / t2;
  const acrossFactor: number = isCubic ? 0 : 1 / t2 - 1 / tSinh;
  for (let r: number = 0; r < count; ++r) {
    const i: number = first + r;
    const before: number = (i + segments - 1) % segments;
    const after: number = i % segments;
    const hb: number = periodicWidth(xs, n, period, before);
    const ha: number = periodicWidth(xs, n, period, after);
    if (isCubic) {
      scratch[r] = hb / 6;
      scratch[n + r] = hb / 3 + ha / 3;
      scratch[2 * n + r] = ha / 6;
    } else {
      scratch[r] = hb * acrossFactor;
      scratch[n + r] = hb * ownFactor + ha * ownFactor;
      scratch[2 * n + r] = ha * acrossFactor;
    }
    scratch[3 * n + r] =
      (ys[(after + 1) % n]! - ys[after]!) / ha -
      (ys[(before + 1) % n]! - ys[before]!) / hb;
  }
  if (period === 0) {
    m[0] = 0;
    m[n - 1] = 0;
    eliminateTensionSystem(count, n, 3 * n, scratch, m, 1);
    return;
  }
  if (n === 2) {
    // both neighbours of each knot are the other knot
    const b0: number = scratch[n]!;
    const c0: number = scratch[0]! + scratch[2 * n]!;
    const c1: number = scratch[1]! + scratch[2 * n + 1]!;
    const b1: number = scratch[n + 1]!;
    const det: number = b0 * b1 - c0 * c1;
    m[0] = (scratch[3 * n]! * b1 - c0 * scratch[3 * n + 1]!) / det;
    m[1] = (b0 * scratch[3 * n + 1]! - c1 * scratch[3 * n]!) / det;
    return;
  }
  // corners: beta in row 0 at column n - 1, alpha in row n - 1 at column 0
  const beta: number = scratch[0]!;
  const alpha: number = scratch[2 * n + n - 1]!;
  const gamma: number = -scratch[n]!;
  scratch[n] = scratch[n]! - gamma;
  scratch[2 * n - 1] = scratch[2 * n - 1]! - (alpha * beta) / gamma;
  eliminateTensionSystem(n, n, 3 * n, scratch, m, 0);
  for (let r: number = 0; r < n; ++r)
    scratch[3 * n + r] = r === 0 ? gamma : r === n - 1 ? alpha : 0;
  eliminateTensionSystem(n, n, 3 * n, scratch, scratch, 6 * n);
  const z: number = 6 * n;
  const factor: number =
    (m[0]! + (beta * m[n - 1]!) / gamma) /
    (1 + scratch[z]! + (beta * scratch[z + n - 1]!) / gamma);
  for (let r: number = 0; r < n; ++r) m[r] = m[r]! - factor * scratch[z + r]!;
}
