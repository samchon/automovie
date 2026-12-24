import {
  compareMotionKeyFractions,
  multiplyMotionKeyFractions,
  subtractMotionKeyFractions,
} from "../exact-polynomials/motionKeyFraction";
import type { IRegionPoint } from "./IRegionPoint";

/** Exact side of `point` from the line `from` to `to`: 1 left, -1 right, 0 on it. */
export function regionTurn(
  from: IRegionPoint,
  to: IRegionPoint,
  point: IRegionPoint,
): number {
  return compareMotionKeyFractions(
    multiplyMotionKeyFractions(
      subtractMotionKeyFractions(to.x, from.x),
      subtractMotionKeyFractions(point.y, from.y),
    ),
    multiplyMotionKeyFractions(
      subtractMotionKeyFractions(to.y, from.y),
      subtractMotionKeyFractions(point.x, from.x),
    ),
  );
}
