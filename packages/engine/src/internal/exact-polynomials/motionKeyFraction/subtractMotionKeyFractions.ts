import type { IMotionKeyFraction } from "./IMotionKeyFraction";
import { addMotionKeyFractions } from "./addMotionKeyFractions";
import { scaleMotionKeyFraction } from "./scaleMotionKeyFraction";

/** Subtract `b` from `a` into a reduced fraction. */
export function subtractMotionKeyFractions(
  a: IMotionKeyFraction,
  b: IMotionKeyFraction,
): IMotionKeyFraction {
  return addMotionKeyFractions(a, scaleMotionKeyFraction(b, -1n));
}
