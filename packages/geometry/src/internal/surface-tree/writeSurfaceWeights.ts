import { roundMotionKeyFraction } from "../exact-polynomials/motionKeyFraction/roundMotionKeyFraction";
import type { IExactTriangleWitness } from "../triangle-geometry/IExactTriangleWitness";

/** Round all three shares independently, including the share of the first corner. */
export function writeSurfaceWeights(
  { divisor, s, t }: IExactTriangleWitness,
  weights: Float64Array,
): void {
  weights[0] = roundMotionKeyFraction({ numerator: divisor - s - t, denominator: divisor });
  weights[1] = roundMotionKeyFraction({ numerator: s, denominator: divisor });
  weights[2] = roundMotionKeyFraction({ numerator: t, denominator: divisor });
}
