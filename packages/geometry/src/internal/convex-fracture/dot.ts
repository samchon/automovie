import {
  addMotionKeyFractions,
  multiplyMotionKeyFractions,
} from "../exact-polynomials/motionKeyFraction";
import { type IPoint } from "./IPoint";
import { type Scalar } from "./Scalar";

export function dot(a: IPoint, b: IPoint): Scalar {
  return addMotionKeyFractions(
    addMotionKeyFractions(
      multiplyMotionKeyFractions(a.x, b.x),
      multiplyMotionKeyFractions(a.y, b.y),
    ),
    multiplyMotionKeyFractions(a.z, b.z),
  );
}
