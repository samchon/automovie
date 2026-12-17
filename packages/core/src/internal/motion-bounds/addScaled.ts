import {
  addMotionKeyFractions,
  multiplyMotionKeyFractions,
} from "../exact-polynomials/motionKeyFraction";
import type { FractionVector } from "./FractionVector";
import type { Scalar } from "./Scalar";

export function addScaled(
  a: FractionVector,
  b: FractionVector,
  s: Scalar,
): FractionVector {
  return [
    addMotionKeyFractions(a[0], multiplyMotionKeyFractions(b[0], s)),
    addMotionKeyFractions(a[1], multiplyMotionKeyFractions(b[1], s)),
    addMotionKeyFractions(a[2], multiplyMotionKeyFractions(b[2], s)),
  ];
}
