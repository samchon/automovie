import {
  multiplyMotionKeyFractions,
  type IMotionKeyFraction,
} from "../../exact-polynomials/motionKeyFraction";

/** Square an exact fraction. */
export function squareMotionKeyFraction(
  value: IMotionKeyFraction,
): IMotionKeyFraction {
  return multiplyMotionKeyFractions(value, value);
}
