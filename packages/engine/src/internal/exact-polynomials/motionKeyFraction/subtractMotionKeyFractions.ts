import type { IMotionKeyFraction } from "./IMotionKeyFraction";
import { addMotionKeyFractions } from "./addMotionKeyFractions";
import { scaleMotionKeyFraction } from "./scaleMotionKeyFraction";

export function subtractMotionKeyFractions(
  a: IMotionKeyFraction,
  b: IMotionKeyFraction,
): IMotionKeyFraction {
  return addMotionKeyFractions(a, scaleMotionKeyFraction(b, -1n));
}
