import type { IMotionKeyFraction } from "./IMotionKeyFraction";
import { compareMotionKeyFractions } from "./compareMotionKeyFractions";

/** Return the larger fraction, `a` on a tie. */
export function maxMotionKeyFraction(
  a: IMotionKeyFraction,
  b: IMotionKeyFraction,
): IMotionKeyFraction {
  return compareMotionKeyFractions(a, b) >= 0 ? a : b;
}
