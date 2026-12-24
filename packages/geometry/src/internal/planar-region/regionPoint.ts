import type { IMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";
import type { IRegionPoint } from "./IRegionPoint";

/** Name an exact point by its reduced coordinates. */
export function regionPoint(
  x: IMotionKeyFraction,
  y: IMotionKeyFraction,
): IRegionPoint {
  return {
    x,
    y,
    key: `${x.numerator}/${x.denominator},${y.numerator}/${y.denominator}`,
  };
}
