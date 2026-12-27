import type { IAutoMovieQuaternion } from "@automovie/interface";

import {
  MOTION_KEY_ZERO,
  addMotionKeyFractions as add,
  divideMotionKeyFractions as divide,
  makeMotionKeyFraction as ratio,
  multiplyMotionKeyFractions as multiply,
  roundMotionKeyFraction as round,
  subtractMotionKeyFractions as subtract,
  toMotionKeyFraction as fraction,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import { integerSqrt } from "../exact-polynomials/motionKeyFraction/integerSqrt";
import { ARC_COMPONENTS } from "./ARC_COMPONENTS";
import type { ITraveller } from "./ITraveller";

/**
 * Bisect the shorter quaternion arc at the exact fraction of a pace.
 * The normalized sum bisects a great circle. The unrounded dot product
 * chooses the hemisphere even at a nearly cancelling half turn.
 *
 * At scale S, truncating four components costs at most 2/S in norm.
 * Flooring the reciprocal length costs at most another 3/S for vectors
 * of length below three. A true midpoint sum has length at least sqrt(2),
 * so normalizing the sum multiplies the larger endpoint error by at
 * most 4/sqrt(2). Thus after 112 halvings the error is below
 * 32 * 3^112 / 2^320. Dropping to 120 bits adds at most 2^-119.
 * The remaining physical arc is at most pi / 2^112. Including the
 * final normalization and doubling the quaternion angle, displacement
 * is below reach / 2^107, charged by arcError.
 */
export function arcRotation(
  from: ITraveller.IStop,
  to: ITraveller.IStop,
  time: number,
): IAutoMovieQuaternion & { readonly [ARC_COMPONENTS]: readonly IMotionKeyFraction[] } {
  const a = components(from.rotation);
  const b = components(to.rotation);
  const dot = a.reduce((sum, x, i) => add(sum, multiply(x, b[i]!)), MOTION_KEY_ZERO);
  let left: bigint[] = unit(a.map(fixed));
  let right: bigint[] = unit(b.map(fixed));
  if (dot.numerator < 0n) right = right.map((x) => -x);
  const start = fraction(from.time);
  const phase = divide(subtract(fraction(time), start), subtract(fraction(to.time), start));
  let rest: bigint = phase.numerator;
  for (let i: number = 0; i < 112 && rest !== 0n; ++i) {
    const mid: bigint[] = unit(left.map((x, k) => x + right[k]!));
    rest *= 2n;
    if (rest < phase.denominator) right = mid;
    else {
      left = mid;
      rest -= phase.denominator;
    }
  }
  const values: IMotionKeyFraction[] = left.map((x) => ratio(x >> 200n, 1n << 120n));
  return {
    x: round(values[0]!), y: round(values[1]!), z: round(values[2]!), w: round(values[3]!),
    [ARC_COMPONENTS]: values,
  };
}

const SCALE: bigint = 1n << 320n;

function components(q: IAutoMovieQuaternion): IMotionKeyFraction[] {
  return [q.x, q.y, q.z, q.w].map(fraction);
}

function fixed(x: IMotionKeyFraction): bigint {
  return x.numerator * SCALE / x.denominator;
}

function unit(v: readonly bigint[]): bigint[] {
  const square: bigint = v.reduce((sum, x) => sum + x * x, 0n);
  const factor: bigint = integerSqrt((1n << 1280n) / square);
  return v.map((x) => x * factor / SCALE);
}
