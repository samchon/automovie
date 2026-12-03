import type { IAutoMovieBinary64Dyadic } from "@automovie/interface";

import { AutoMovieEngineMath } from "../AutoMovieEngineMath";

/** Exact arithmetic used only while preparing curves and their proofs. */
export namespace MotionKeyFraction {
  export const zero: MotionKeyFraction.IMotionKeyFraction = { numerator: 0n, denominator: 1n };
  export const one: MotionKeyFraction.IMotionKeyFraction = { numerator: 1n, denominator: 1n };

  export function make(n: bigint, d: bigint = 1n): MotionKeyFraction.IMotionKeyFraction {
    if (n === 0n) return zero;
    const divisor: bigint = gcd(n, d);
    const signed: bigint = d < 0n ? -divisor : divisor;
    return { numerator: n / signed, denominator: d / signed };
  }

  export function from(value: number): MotionKeyFraction.IMotionKeyFraction {
    const { significand, exponent }: IAutoMovieBinary64Dyadic =
      AutoMovieEngineMath.decomposeFiniteBinary64(value);
    return exponent >= 0
      ? make(significand << BigInt(exponent))
      : make(significand, 1n << BigInt(-exponent));
  }

  export function add(
    a: MotionKeyFraction.IMotionKeyFraction,
    b: MotionKeyFraction.IMotionKeyFraction,
  ): MotionKeyFraction.IMotionKeyFraction {
    return make(
      a.numerator * b.denominator + b.numerator * a.denominator,
      a.denominator * b.denominator,
    );
  }

  export function subtract(
    a: MotionKeyFraction.IMotionKeyFraction,
    b: MotionKeyFraction.IMotionKeyFraction,
  ): MotionKeyFraction.IMotionKeyFraction {
    return add(a, scale(b, -1n));
  }

  export function multiply(
    a: MotionKeyFraction.IMotionKeyFraction,
    b: MotionKeyFraction.IMotionKeyFraction,
  ): MotionKeyFraction.IMotionKeyFraction {
    return make(a.numerator * b.numerator, a.denominator * b.denominator);
  }

  export function divide(
    a: MotionKeyFraction.IMotionKeyFraction,
    b: MotionKeyFraction.IMotionKeyFraction,
  ): MotionKeyFraction.IMotionKeyFraction {
    return make(a.numerator * b.denominator, a.denominator * b.numerator);
  }

  export function scale(
    a: MotionKeyFraction.IMotionKeyFraction,
    n: bigint,
    d: bigint = 1n,
  ): MotionKeyFraction.IMotionKeyFraction {
    return make(a.numerator * n, a.denominator * d);
  }

  export function compare(
    a: MotionKeyFraction.IMotionKeyFraction,
    b: MotionKeyFraction.IMotionKeyFraction,
  ): number {
    const difference: bigint =
      a.numerator * b.denominator - b.numerator * a.denominator;
    return difference > 0n ? 1 : difference < 0n ? -1 : 0;
  }

  export function minimum(
    a: MotionKeyFraction.IMotionKeyFraction,
    b: MotionKeyFraction.IMotionKeyFraction,
  ): MotionKeyFraction.IMotionKeyFraction {
    return compare(a, b) <= 0 ? a : b;
  }

  export function maximum(
    a: MotionKeyFraction.IMotionKeyFraction,
    b: MotionKeyFraction.IMotionKeyFraction,
  ): MotionKeyFraction.IMotionKeyFraction {
    return compare(a, b) >= 0 ? a : b;
  }

  export function absolute(a: MotionKeyFraction.IMotionKeyFraction): MotionKeyFraction.IMotionKeyFraction {
    return a.numerator < 0n ? scale(a, -1n) : a;
  }

  /** Round on the binary64 grid using the quotient and exact remainder. */
  export function round(
    a: MotionKeyFraction.IMotionKeyFraction,
    direction: -1 | 0 | 1 = 0,
  ): number {
    if (a.numerator === 0n) return 0;
    if (a.numerator < 0n)
      return -round(
        absolute(a),
        direction === 0 ? 0 : direction === 1 ? -1 : 1,
      );
    const grid: number = Math.max(-1074, exponent(a) - 52);
    if (grid > 971) return direction < 0 ? Number.MAX_VALUE : Infinity;
    const { numerator, denominator }: MotionKeyFraction.IMotionKeyFraction = onGrid(a, grid);
    let mantissa: bigint = numerator / denominator;
    const remainder: bigint = numerator % denominator;
    if (
      (direction > 0 && remainder !== 0n) ||
      (direction === 0 &&
        (2n * remainder > denominator ||
          (2n * remainder === denominator && (mantissa & 1n) !== 0n)))
    )
      ++mantissa;
    return Number(mantissa) * 2 ** grid;
  }

  /** Enclose a nonnegative square root by exact integer-square comparisons. */
  export function sqrt(a: MotionKeyFraction.IMotionKeyFraction, direction: -1 | 0 | 1): number {
    if (a.numerator === 0n) return 0;
    const grid: number = Math.max(-1074, Math.floor(exponent(a) / 2) - 52);
    if (grid > 971) return direction < 0 ? Number.MAX_VALUE : Infinity;
    const { numerator, denominator }: MotionKeyFraction.IMotionKeyFraction = onGrid(a, 2 * grid);
    let mantissa: bigint = integerSqrt(numerator / denominator);
    if (direction > 0 && mantissa * mantissa * denominator < numerator)
      ++mantissa;
    if (direction === 0) {
      const twiceMid: bigint = 2n * mantissa + 1n;
      const boundary: bigint = twiceMid * twiceMid * denominator;
      if (
        4n * numerator > boundary ||
        (4n * numerator === boundary && (mantissa & 1n) !== 0n)
      )
        ++mantissa;
    }
    return Number(mantissa) * 2 ** grid;
  }

  /** Clear positive denominators before a fixed-degree integer sign computation. */
  export function integers(values: readonly MotionKeyFraction.IMotionKeyFraction[]): bigint[] {
    const denominator: bigint = values.reduce(
      (common: bigint, value: MotionKeyFraction.IMotionKeyFraction): bigint =>
        (common / gcd(common, value.denominator)) * value.denominator,
      1n,
    );
    return values.map(
      (value: MotionKeyFraction.IMotionKeyFraction): bigint =>
        value.numerator * (denominator / value.denominator),
    );
  }

  function gcd(a: bigint, b: bigint): bigint {
    while (b !== 0n) [a, b] = [b, a % b];
    return a < 0n ? -a : a;
  }

  function exponent({ numerator, denominator }: MotionKeyFraction.IMotionKeyFraction): number {
    const shift: number =
      numerator.toString(2).length - denominator.toString(2).length;
    const below: boolean =
      shift < 0
        ? numerator << BigInt(-shift) < denominator
        : numerator < denominator << BigInt(shift);
    return below ? shift - 1 : shift;
  }

  function onGrid(a: MotionKeyFraction.IMotionKeyFraction, power: number): MotionKeyFraction.IMotionKeyFraction {
    return power < 0
      ? { numerator: a.numerator << BigInt(-power), denominator: a.denominator }
      : { numerator: a.numerator, denominator: a.denominator << BigInt(power) };
  }

  // Integer Newton iteration from an upper power of two.
  function integerSqrt(value: bigint): bigint {
    if (value <= 1n) return value;
    let upper: bigint = 1n << BigInt(Math.ceil(value.toString(2).length / 2));
    for (;;) {
      const next: bigint = (upper + value / upper) >> 1n;
      if (next >= upper) return upper;
      upper = next;
    }
  }

  /** An exact rational with positive denominator. */
  export interface IMotionKeyFraction {
    readonly numerator: bigint;
    readonly denominator: bigint;
  }
}
