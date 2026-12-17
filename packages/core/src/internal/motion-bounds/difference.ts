import { subtractMotionKeyFractions } from "../exact-polynomials/motionKeyFraction";
import type { FractionVector } from "./FractionVector";

export function difference(
  a: FractionVector,
  b: FractionVector,
): FractionVector {
  return [
    subtractMotionKeyFractions(a[0], b[0]),
    subtractMotionKeyFractions(a[1], b[1]),
    subtractMotionKeyFractions(a[2], b[2]),
  ];
}
