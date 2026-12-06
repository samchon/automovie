import {
  type IMotionKeyFraction,
  scaleMotionKeyFraction,
  subtractMotionKeyFractions,
} from "../../exact-polynomials/motionKeyFraction";

/** Reflect a neighboring slope through an edge slope: `2 edge - next`. */
export function extrapolateMotionKeySlope(
  edge: IMotionKeyFraction,
  next: IMotionKeyFraction,
): IMotionKeyFraction {
  return subtractMotionKeyFractions(scaleMotionKeyFraction(edge, 2n), next);
}
