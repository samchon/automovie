import { compareMotionKeyFractions } from "../exact-polynomials/motionKeyFraction";
import type { IFirstProjectilePlaneContactPlaneGap } from "./IFirstProjectilePlaneContactPlaneGap";

export function samePlaneGap(
  a: IFirstProjectilePlaneContactPlaneGap,
  b: IFirstProjectilePlaneContactPlaneGap,
): boolean {
  return (
    compareMotionKeyFractions(a.quadratic, b.quadratic) === 0 &&
    compareMotionKeyFractions(a.linear, b.linear) === 0 &&
    compareMotionKeyFractions(a.constant, b.constant) === 0
  );
}
