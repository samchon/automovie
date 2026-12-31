import { adjacentFloat64 } from "./binary64Operations/adjacentFloat64";
import { roundDyadicQuotient } from "./binary64Operations/roundDyadicQuotient";

/** FastTwoSum residual of `a + b`; an exact zero residual never widens a tie. */
export function fastTwoSumResidual(a: number, b: number, sum: number): number {
  return Math.abs(a) >= Math.abs(b) ? (a - sum) + b : (b - sum) + a;
}

/** Least binary64 upper bound of a sum. */
export function upperSum(a: number, b: number): number {
  const sum: number = a + b;
  if (sum === Infinity || a === -Infinity || b === -Infinity) return sum;
  if (sum === -Infinity) return -Number.MAX_VALUE;
  const low: number = Math.abs(a) >= Math.abs(b) ? (a - sum) + b : (b - sum) + a;
  if (low <= 0) return sum;
  return sum === Number.MAX_VALUE ? Infinity : adjacentFloat64(sum, true);
}

/** Greatest binary64 lower bound of a sum. */
export function lowerSum(a: number, b: number): number {
  const result: number = -upperSum(-a, -b);
  return result === 0 ? 0 : result;
}

/** Outward-rounded product of two nonnegative binary64 numbers. */
export function upperProduct(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  if (a === 1) return b;
  if (b === 1) return a;
  const raw: number = a * b;
  if (raw === 0) return Number.MIN_VALUE;
  return raw >= Number.MAX_VALUE ? Infinity : adjacentFloat64(raw, true);
}

/** Downward-rounded product of two nonnegative binary64 numbers. */
export function lowerProduct(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  if (a === Infinity || b === Infinity) return Infinity;
  const raw: number = a * b;
  if (raw === 0) return 0;
  return raw === Infinity ? Number.MAX_VALUE : adjacentFloat64(raw, false);
}

/** Outward-rounded quotient `a / b` for `a >= 0`, `b > 0`. */
export function upperDiv(a: number, b: number): number {
  if (a === 0) return 0;
  if (a === Infinity || b === 0) return Infinity;
  const raw: number = a / b;
  if (raw === 0) return Number.MIN_VALUE;
  return raw === Infinity ? Infinity : adjacentFloat64(raw, true);
}

/** Downward-rounded quotient `a / b` for `a >= 0`, `b > 0`. */
export function lowerDiv(a: number, b: number): number {
  if (a === 0 || b === Infinity) return 0;
  if (a === Infinity || b === 0) return Infinity;
  const raw: number = a / b;
  if (raw === 0) return 0;
  return raw === Infinity ? Number.MAX_VALUE : adjacentFloat64(raw, false);
}

/** Downward-rounded product of two signed binary64 numbers. */
export function signedProductLower(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return (a > 0) === (b > 0)
    ? lowerProduct(Math.abs(a), Math.abs(b))
    : -upperProduct(Math.abs(a), Math.abs(b));
}

/** Upward-rounded product of two signed binary64 numbers. */
export function signedProductUpper(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return (a > 0) === (b > 0)
    ? upperProduct(Math.abs(a), Math.abs(b))
    : -lowerProduct(Math.abs(a), Math.abs(b));
}

/** Downward-rounded product of two binary64 intervals. */
export function intervalProductLower(aLo: number, aHi: number, bLo: number, bHi: number): number {
  return Math.min(
    signedProductLower(aLo, bLo),
    signedProductLower(aLo, bHi),
    signedProductLower(aHi, bLo),
    signedProductLower(aHi, bHi),
  );
}

/** Upward-rounded product of two binary64 intervals. */
export function intervalProductUpper(aLo: number, aHi: number, bLo: number, bHi: number): number {
  return Math.max(
    signedProductUpper(aLo, bLo),
    signedProductUpper(aLo, bHi),
    signedProductUpper(aHi, bLo),
    signedProductUpper(aHi, bHi),
  );
}

/** Round a signed dyadic coordinate once. */
export function roundSeparationCoordinate(value: bigint, exponent: number): number {
  const magnitude = roundDyadicQuotient(
    { significand: value < 0n ? -value : value, exponent },
    { significand: 1n, exponent: 0 },
  );
  return value < 0n ? -magnitude : magnitude;
}
