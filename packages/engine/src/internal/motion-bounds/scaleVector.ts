import { multiplyMotionKeyFractions } from "../exact-polynomials/motionKeyFraction";

import type { Scalar } from "./Scalar";
import type { FractionVector } from "./FractionVector";

export function scaleVector(v: FractionVector, s: Scalar): FractionVector {
  return [
    multiplyMotionKeyFractions(v[0], s),
    multiplyMotionKeyFractions(v[1], s),
    multiplyMotionKeyFractions(v[2], s),
  ];
}
