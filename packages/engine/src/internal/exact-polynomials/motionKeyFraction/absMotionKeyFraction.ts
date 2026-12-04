import type { IMotionKeyFraction } from "./IMotionKeyFraction";
import { scaleMotionKeyFraction } from "./scaleMotionKeyFraction";

export function absMotionKeyFraction(a: IMotionKeyFraction): IMotionKeyFraction {
  return a.numerator < 0n ? scaleMotionKeyFraction(a, -1n) : a;
}
