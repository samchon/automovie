import { multiplyMotionKeyFractions } from "../exact-polynomials/motionKeyFraction";
import { type IPoint } from "./IPoint";
import { type Scalar } from "./Scalar";

export function scale(point: IPoint, factor: Scalar): IPoint {
  return {
    x: multiplyMotionKeyFractions(point.x, factor),
    y: multiplyMotionKeyFractions(point.y, factor),
    z: multiplyMotionKeyFractions(point.z, factor),
  };
}
