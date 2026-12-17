import {
  compareMotionKeyFractions,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";

export function insideProjectileRoundContact(
  projection: IMotionKeyFraction,
  squaredLength: IMotionKeyFraction,
): boolean {
  return projection.numerator >= 0n &&
    compareMotionKeyFractions(projection, squaredLength) <= 0;
}
