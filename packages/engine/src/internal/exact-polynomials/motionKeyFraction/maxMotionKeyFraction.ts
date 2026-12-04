import type { IMotionKeyFraction } from "./IMotionKeyFraction";
import { compareMotionKeyFractions } from "./compareMotionKeyFractions";

export function maxMotionKeyFraction(
  a: IMotionKeyFraction,
  b: IMotionKeyFraction,
): IMotionKeyFraction {
  return compareMotionKeyFractions(a, b) >= 0 ? a : b;
}
