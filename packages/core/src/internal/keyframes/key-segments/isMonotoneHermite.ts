import type { IMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction";

/**
 * Test the sign of a Hermite segment's derivative without dividing by the slope.
 *
 * Orient the segment uphill and clear the three positive denominators. The
 * derivative in Bernstein form is x(1-u)^2 + 2y u(1-u) + z u^2. For x,z >= 0,
 * subtract the square (sqrt(x)(1-u) - sqrt(z)u)^2. The remainder has the sign
 * of y + sqrt(xz). This is necessary where the square vanishes, or by taking
 * the one-sided limit at a zero endpoint. Compare squares only for y < 0.
 */
export function isMonotoneHermite(
  slope: IMotionKeyFraction,
  m0: IMotionKeyFraction,
  m1: IMotionKeyFraction,
): boolean {
  if (m0.numerator === 0n && m1.numerator === 0n) return true;
  const rise: bigint = slope.numerator;
  if (rise === 0n) return false;
  const start: bigint = rise < 0n ? -m0.numerator : m0.numerator;
  const end: bigint = rise < 0n ? -m1.numerator : m1.numerator;
  if (start < 0n || end < 0n) return false;
  const x: bigint = start * m1.denominator * slope.denominator;
  const z: bigint = end * m0.denominator * slope.denominator;
  const y: bigint = 3n * (rise < 0n ? -rise : rise) * m0.denominator * m1.denominator -
    x -
    z;
  return y >= 0n || y * y <= x * z;
}
