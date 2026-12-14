import {
  addMotionKeyFractions,
  multiplyMotionKeyFractions,
} from "../exact-polynomials/motionKeyFraction";
import type { FractionVector } from "./FractionVector";
import type { Scalar } from "./Scalar";

export function dot(a: FractionVector, b: FractionVector): Scalar {
  return addMotionKeyFractions(
    addMotionKeyFractions(
      multiplyMotionKeyFractions(a[0], b[0]),
      multiplyMotionKeyFractions(a[1], b[1]),
    ),
    multiplyMotionKeyFractions(a[2], b[2]),
  );
}
