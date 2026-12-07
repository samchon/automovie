import {
  addMotionKeyFractions,
  scaleMotionKeyFraction,
  subtractMotionKeyFractions,
  type IMotionKeyFraction,
} from "../../exact-polynomials/motionKeyFraction";
import type { IHermiteRate } from "./IHermiteRate";

/** Expand a unit cubic Hermite segment's rate from its slope and end tangents. */
export function hermiteRateCoefficients(
  slope: IMotionKeyFraction,
  m0: IMotionKeyFraction,
  m1: IMotionKeyFraction,
): IHermiteRate {
  return {
    a: scaleMotionKeyFraction(
      subtractMotionKeyFractions(
        addMotionKeyFractions(m0, m1),
        scaleMotionKeyFraction(slope, 2n),
      ),
      3n,
    ),
    b: subtractMotionKeyFractions(
      scaleMotionKeyFraction(slope, 6n),
      addMotionKeyFractions(
        scaleMotionKeyFraction(m0, 4n),
        scaleMotionKeyFraction(m1, 2n),
      ),
    ),
    c: m0,
  };
}
