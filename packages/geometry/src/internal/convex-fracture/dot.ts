import { addMotionKeyFractions, multiplyMotionKeyFractions } from "../exact-polynomials/motionKeyFraction";
import { type Scalar } from "./Scalar";
import { type IPoint } from "./IPoint";

export function dot(a: IPoint, b: IPoint): Scalar {
  return addMotionKeyFractions(
    addMotionKeyFractions(
      multiplyMotionKeyFractions(a.x, b.x),
      multiplyMotionKeyFractions(a.y, b.y),
    ),
    multiplyMotionKeyFractions(a.z, b.z),
  );
}
