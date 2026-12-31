import type { IAutoMovieQuaternion } from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations";
import {
  MOTION_KEY_ZERO,
  addMotionKeyFractions,
  divideMotionKeyFractions,
  makeMotionKeyFraction,
  multiplyMotionKeyFractions,
  roundMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import { integerSqrt } from "../exact-polynomials/motionKeyFraction/integerSqrt";
import type { ITraveller } from "./ITraveller";

/**
 * Prepare the shorter quaternion arc of a pace for exact fractions of it.
 *
 * With unit ends a and b, their angle w and the unit part e of b square to
 * a, the arc is a cos(f w) + e sin(f w). The roots and the angle belong to
 * the pace, so a second takes two series and eight products. The unrounded
 * dot product chooses the hemisphere even at a nearly cancelling half turn.
 *
 * All is counted in units of 2^-256. Each product drops less than one, and
 * a series up to pi / 2 ends within 60 terms. The error of e is that of the
 * square part over its length sin(w), and sin(f w) is no longer than that,
 * so near ends lose nothing. The binary64 angle is off by d < 2^-49, and
 * d + d³ / 6 leaves d^5. All of it stays below 2^-240. Dropping to 120 bits
 * adds at most 2^-119. Including the final normalization and doubling the
 * quaternion angle, displacement is below reach / 2^107, charged by arcError.
 */
export function prepareArcRotation(
  from: ITraveller.IStop,
  to: ITraveller.IStop,
): (time: number) => IAutoMovieQuaternion & { readonly arcComponents: readonly IMotionKeyFraction[] } {
  const p: IMotionKeyFraction[] = components(from.rotation);
  const q: IMotionKeyFraction[] = components(to.rotation);
  const dot: IMotionKeyFraction = p.reduce((sum, x, i) => addMotionKeyFractions(sum, multiplyMotionKeyFractions(x, q[i]!)), MOTION_KEY_ZERO);
  const a: bigint[] = unit(p.map(fixed));
  const b: bigint[] = unit(q.map(fixed)).map((x) => dot.numerator < 0n ? -x : x);
  const cosine: bigint = a.reduce((sum, x, i) => sum + times(x, b[i]!), 0n);
  const square: bigint[] = b.map((x, i) => x - times(cosine, a[i]!));
  const sine: bigint = integerSqrt(square.reduce((sum, x) => sum + x * x, 0n));
  // Ends that agree to 256 bits span nothing that arcError does not hold.
  const e: bigint[] = square.map((x) => sine === 0n ? 0n : (x * ONE) / sine);
  const near: bigint = fixed(toMotionKeyFraction(atan2Binary64(Number(sine), Number(cosine))));
  const [s, c] = turn(near);
  const d: bigint = times(sine, c) - times(cosine, s);
  const angle: bigint = near + d + times(times(d, d), d) / 6n;
  const start: IMotionKeyFraction = toMotionKeyFraction(from.time);
  const duration: IMotionKeyFraction = subtractMotionKeyFractions(toMotionKeyFraction(to.time), start);
  return (time) => {
    const phase: IMotionKeyFraction = divideMotionKeyFractions(subtractMotionKeyFractions(toMotionKeyFraction(time), start), duration);
    const [along, rest] = turn((angle * phase.numerator) / phase.denominator);
    const values: IMotionKeyFraction[] = a.map((x, i) =>
      makeMotionKeyFraction((x * rest + e[i]! * along) >> (2n * BITS - KEPT), 1n << KEPT));
    return {
      x: roundMotionKeyFraction(values[0]!), y: roundMotionKeyFraction(values[1]!), z: roundMotionKeyFraction(values[2]!), w: roundMotionKeyFraction(values[3]!),
      arcComponents: values,
    };
  };
}

const BITS: bigint = 256n;
const ONE: bigint = 1n << BITS;

/** Bits after the point of the components that are given. */
const KEPT: bigint = 120n;

/** Sum the series of the sine and the cosine of an angle from 0 to pi / 2. */
function turn(angle: bigint): readonly [sine: bigint, cosine: bigint] {
  const sums: [bigint, bigint] = [0n, ONE];
  let term: bigint = ONE;
  for (let k: number = 1; term !== 0n; ++k) {
    term = times(term, angle) / BigInt(k);
    sums[k % 2 === 1 ? 0 : 1] += k % 4 === 1 || k % 4 === 0 ? term : -term;
  }
  return sums;
}

function times(x: bigint, y: bigint): bigint {
  return (x * y) >> BITS;
}

function components(q: IAutoMovieQuaternion): IMotionKeyFraction[] {
  return [q.x, q.y, q.z, q.w].map(toMotionKeyFraction);
}

function fixed(x: IMotionKeyFraction): bigint {
  return (x.numerator * ONE) / x.denominator;
}

function unit(v: readonly bigint[]): bigint[] {
  const square: bigint = v.reduce((sum, x) => sum + x * x, 0n);
  const factor: bigint = integerSqrt((1n << (4n * BITS)) / square);
  return v.map((x) => times(x, factor));
}
