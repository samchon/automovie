import type { IMotionKeyFraction } from "./IMotionKeyFraction";
import { compareMotionKeyFractions } from "./compareMotionKeyFractions";

/** Return the smaller fraction, `a` on a tie. */
export function minMotionKeyFraction(
  a: IMotionKeyFraction,
  b: IMotionKeyFraction,
): IMotionKeyFraction {
  return compareMotionKeyFractions(a, b) <= 0 ? a : b;
}
