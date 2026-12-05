import type { IAutoMovieBinary64Dyadic } from "@automovie/interface";

import { AutoMovieEngineMath } from "../../../math/AutoMovieEngineMath";

/**
 * `a b / c`, for finite nonnegative `a` and `b` and finite positive `c`,
 * rounded once to the nearest double: the ordinary quotient where its
 * intermediate product and result are normal, else the exact rational of the
 * three doubles' dyadic expansions rounded to nearest, ties to even, so a
 * trajectory's graded component never loses a representable value to an
 * intermediate underflow or overflow. Ported unchanged from the archetype
 * trajectory's former mass arithmetic, so a graded leg's place keeps its bits.
 */
export function motionTrajectoryRatio(a: number, b: number, c: number): number {
  if (a === 0 || b === 0) return 0;
  const numerator: number = a * b;
  const ordinary: number = numerator / c;
  if (
    numerator >= NORMAL &&
    c >= NORMAL &&
    ordinary >= NORMAL &&
    ordinary < HIGH
  )
    return ordinary;
  return quotient(product([a, b]), product([c, 1]));
}

/** The least positive normal double. */
const NORMAL: number = 2 ** -1022;

/** Where the largest finite binade begins. */
const HIGH: number = 2 ** 1023;

/**
 * The exact product of doubles as a dyadic.
 */
function product(values: readonly number[]): IAutoMovieBinary64Dyadic {
  let integer: bigint = 1n;
  let exponent: number = 0;
  for (const value of values) {
    const term: IAutoMovieBinary64Dyadic =
      AutoMovieEngineMath.decomposeFiniteBinary64(value);
    integer *= term.significand;
    exponent += term.exponent;
  }
  return { significand: integer, exponent };
}

/**
 * An exact positive rational rounded to the nearest double, ties to even,
 * subnormals included.
 */
function quotient(
  numerator: IAutoMovieBinary64Dyadic,
  denominator: IAutoMovieBinary64Dyadic,
): number {
  const n: bigint = numerator.significand;
  const d: bigint = denominator.significand;
  const bitDifference: number = n.toString(2).length - d.toString(2).length;
  let exponent: number =
    bitDifference + numerator.exponent - denominator.exponent;
  if (
    bitDifference >= 0
      ? n < d << BigInt(bitDifference)
      : n << BigInt(-bitDifference) < d
  )
    exponent--;
  if (exponent > 1023) return Infinity;
  if (exponent < -1075) return 0;
  const power: number = Math.max(exponent - 52, -1074);
  const shift: number = numerator.exponent - denominator.exponent - power;
  const top: bigint = shift >= 0 ? n << BigInt(shift) : n;
  const bottom: bigint = shift < 0 ? d << BigInt(-shift) : d;
  let rounded: bigint = top / bottom;
  const remainder: bigint = top % bottom;
  if (
    2n * remainder > bottom ||
    (2n * remainder === bottom && (rounded & 1n) !== 0n)
  )
    rounded++;
  return Number(rounded) * 2 ** power;
}
