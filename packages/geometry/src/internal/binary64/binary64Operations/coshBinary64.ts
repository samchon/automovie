import { expBinary64 } from "./expBinary64";

/**
 * Evaluate the hyperbolic cosine of a number identically on every IEEE 754 binary64 host.
 *
 * It is half the sum of the two exponentials. The error is below two units in the last place,
 * and below three where the exponential overflows.
 */
export function coshBinary64(x: number): number {
  const size: number = Math.abs(x);
  const half: number = size > GREAT ? expBinary64(size / 2) : 0;
  return half
    ? (half / 2) * half
    : (expBinary64(size) + expBinary64(-size)) / 2;
}

/** From here on the exponential itself overflows before the result does. */
const GREAT: number = 709;
