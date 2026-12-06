import { addMotionKeyFractions, multiplyMotionKeyFractions } from "../exact-polynomials/motionKeyFraction";

import type { Scalar } from "./Scalar";
import type { FractionVector } from "./FractionVector";

export function addScaled(a: FractionVector, b: FractionVector, s: Scalar): FractionVector {
  return [
    addMotionKeyFractions(a[0], multiplyMotionKeyFractions(b[0], s)),
    addMotionKeyFractions(a[1], multiplyMotionKeyFractions(b[1], s)),
    addMotionKeyFractions(a[2], multiplyMotionKeyFractions(b[2], s)),
  ];
}
