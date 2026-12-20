import type { IMotionKeyFraction } from "./IMotionKeyFraction";
import { scaleMotionKeyFraction } from "./scaleMotionKeyFraction";

/** Return a fraction's absolute value. */
export function absMotionKeyFraction(
  a: IMotionKeyFraction,
): IMotionKeyFraction {
  return a.numerator < 0n ? scaleMotionKeyFraction(a, -1n) : a;
}
