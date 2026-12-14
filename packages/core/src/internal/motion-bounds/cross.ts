import {
  multiplyMotionKeyFractions,
  subtractMotionKeyFractions,
} from "../exact-polynomials/motionKeyFraction";
import type { FractionVector } from "./FractionVector";

export function cross(a: FractionVector, b: FractionVector): FractionVector {
  return [
    subtractMotionKeyFractions(
      multiplyMotionKeyFractions(a[1], b[2]),
      multiplyMotionKeyFractions(a[2], b[1]),
    ),
    subtractMotionKeyFractions(
      multiplyMotionKeyFractions(a[2], b[0]),
      multiplyMotionKeyFractions(a[0], b[2]),
    ),
    subtractMotionKeyFractions(
      multiplyMotionKeyFractions(a[0], b[1]),
      multiplyMotionKeyFractions(a[1], b[0]),
    ),
  ];
}
