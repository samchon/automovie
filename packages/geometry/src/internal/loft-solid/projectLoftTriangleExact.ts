import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { roundDyadicQuotient } from "../binary64/binary64Operations/roundDyadicQuotient";
import type { ILoftSolid } from "./ILoftSolid";
import { exactLoftWitness } from "./exactLoftWitness";

/** Round the exact projection only for the requested output. */
export function projectLoftTriangleExact(
  solid: ILoftSolid,
  index: number,
  x: number,
  y: number,
  z: number,
  shared: Float64Array | undefined,
  byLength: boolean,
): number {
  const { s, t, divisor, residual, denominator } = exactLoftWitness(
    solid,
    index,
    x,
    y,
    z,
  );
  if (shared !== undefined) {
    // No projection uncertainty remains beyond final output rounding.
    shared[0] = 0;
    shared[1] = divide(s, divisor, 0);
    shared[2] = divide(t, divisor, 0);
  }
  if (residual === 0n) return 0;
  if (!byLength) return divide(residual, denominator, 0);
  // Normalize the square before taking its root. Only the final length
  // has to fit between the smallest and largest binary64 exponents.
  const bits: number = residual.toString(2).length -
    denominator.toString(2).length;
  const exponent: number = Math.max(
    -1074,
    Math.min(1023, Math.floor(bits / 2)),
  );
  return Math.sqrt(divide(residual, denominator, -2 * exponent)) *
    powerOfTwo(exponent);

  function divide(top: bigint, bottom: bigint, exponent: number): number {
    return roundDyadicQuotient(
      { significand: top, exponent },
      { significand: bottom, exponent: 0 },
    );
  }
}
