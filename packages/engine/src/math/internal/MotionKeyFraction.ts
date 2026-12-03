import type { IAutoMovieBinary64Dyadic } from "@automovie/interface";

import { AutoMovieEngineMath } from "../AutoMovieEngineMath";

/** Exact arithmetic used only while preparing curves and their proofs. */
export namespace MotionKeyFraction {
  export const zero: MotionKeyFraction.IMotionKeyFraction = {
    numerator: 0n,
    denominator: 1n,
  };
  export const one: MotionKeyFraction.IMotionKeyFraction = {
    numerator: 1n,
    denominator: 1n,
  };

  export function make(n: bigint, d: bigint = 1n): MotionKeyFraction.IMotionKeyFraction {
    if (n === 0n) return zero;
    if (d === 1n) return { numerator: n, denominator: d };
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
    if (a.numerator === 0n) return b;
    if (b.numerator === 0n) return a;
    if (a.denominator === b.denominator)
      return make(a.numerator + b.numerator, a.denominator);
    // CPython v3.13.0 Lib/fractions.py (_add): only the common part of
    // the original denominators can still divide the combined numerator.
    const common: bigint = gcd(a.denominator, b.denominator);
    const left: bigint = a.denominator / common;
    const right: bigint = b.denominator / common;
    const numerator: bigint = a.numerator * right + b.numerator * left;
    if (numerator === 0n) return zero;
    const reduction: bigint = gcd(numerator, common);
    return {
      numerator: numerator / reduction,
      denominator: left * (b.denominator / reduction),
    };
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
    if (a.numerator === 0n || b.numerator === 0n) return zero;
    if (a === b)
      return {
        numerator: a.numerator * a.numerator,
        denominator: a.denominator * a.denominator,
      };
    // CPython v3.13.0 Lib/fractions.py (_mul): cancel across the two
    // fractions before forming their products.
    const left: bigint = gcd(a.numerator, b.denominator);
    const right: bigint = gcd(b.numerator, a.denominator);
    return {
      numerator: (a.numerator / left) * (b.numerator / right),
      denominator: (a.denominator / right) * (b.denominator / left),
    };
  }

  export function divide(
    a: MotionKeyFraction.IMotionKeyFraction,
    b: MotionKeyFraction.IMotionKeyFraction,
  ): MotionKeyFraction.IMotionKeyFraction {
    if (b.numerator === 0n) return make(a.numerator, 0n);
    return multiply(
      a,
      b.numerator > 0n
        ? { numerator: b.denominator, denominator: b.numerator }
        : { numerator: -b.denominator, denominator: -b.numerator },
    );
  }

  export function scale(
    a: MotionKeyFraction.IMotionKeyFraction,
    n: bigint,
    d: bigint = 1n,
  ): MotionKeyFraction.IMotionKeyFraction {
    if (a.numerator === 0n || n === 0n) return zero;
    if (d !== 1n) return multiply(a, make(n, d));
    if (n === 1n) return a;
    if (n === -1n) return { numerator: -a.numerator, denominator: a.denominator };
    const reduction: bigint = gcd(n, a.denominator);
    return {
      numerator: a.numerator * (n / reduction),
      denominator: a.denominator / reduction,
    };
  }

  export function compare(
    a: MotionKeyFraction.IMotionKeyFraction,
    b: MotionKeyFraction.IMotionKeyFraction,
  ): number {
    const difference: bigint = a.denominator === b.denominator
      ? a.numerator - b.numerator
      : a.numerator * b.denominator - b.numerator * a.denominator;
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
    const { numerator, denominator }: MotionKeyFraction.IMotionKeyFraction = onGrid(
      a,
      grid,
    );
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
    const { numerator, denominator }: MotionKeyFraction.IMotionKeyFraction = onGrid(
      a,
      2 * grid,
    );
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

  /** An exact rational with positive denominator. */
  export interface IMotionKeyFraction {
    readonly numerator: bigint;
    readonly denominator: bigint;
  }

  function gcd(a: bigint, b: bigint): bigint {
    if (a < 0n) a = -a;
    if (b < 0n) b = -b;
    if (a === 0n || a === b) return b;
    if (b === 0n) return a;
    if (a === 1n || b === 1n) return 1n;
    // A binary64 denominator is a power of two. The low bit gives the
    // highest power of two that divides the other operand.
    if ((b & (b - 1n)) === 0n) {
      const lowBit: bigint = a & -a;
      return lowBit < b ? lowBit : b;
    }
    if ((a & (a - 1n)) === 0n) {
      const lowBit: bigint = b & -b;
      return lowBit < a ? lowBit : a;
    }
    while (b > 1n) [a, b] = [b, a % b];
    return b === 1n ? 1n : a;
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
}
