import { expBinary64 } from "./expBinary64";

/**
 * Evaluate the hyperbolic sine of a number identically on every IEEE 754 binary64 host.
 *
 * Below one it is the Taylor series, which keeps every digit near zero, and above it is
 * half the difference of the two exponentials. The error is below two units in the last place,
 * and below three where the exponential overflows.
 */
export function sinhBinary64(x: number): number {
  const size: number = Math.abs(x);
  if (size < 1) {
    const square: number = x * x;
    let sum: number = 1;
    for (let k: number = 9; k >= 1; --k)
      sum = 1 + (square /
      (2 *
      k *
      (2 * k +
      1))) * sum;
    return x * sum;
  }
  const half: number = size > GREAT ? expBinary64(size / 2) : 0;
  const value: number = half
    ? (half / 2) * half
    : (expBinary64(size) - expBinary64(-size)) / 2;
  return x < 0 ? -value : value;
}

/** From here on the exponential itself overflows before the result does. */
const GREAT: number = 709;
