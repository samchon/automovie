import { roundMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction/roundMotionKeyFraction";

/** Round the witness coordinate once, even when its share rounds to an endpoint. */
export function slitCoordinate(
  a: bigint, b: bigint, share: bigint, divisor: bigint, units: bigint,
): number {
  return roundMotionKeyFraction({
    numerator: (divisor - share) * a + share * b,
    denominator: divisor * units,
  });
}
