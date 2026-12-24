import {
  multiplyMotionKeyFractions,
  subtractMotionKeyFractions,
} from "../exact-polynomials/motionKeyFraction";
import { type IPoint } from "./IPoint";

export function cross(a: IPoint, b: IPoint): IPoint {
  return {
    x: subtractMotionKeyFractions(
      multiplyMotionKeyFractions(a.y, b.z),
      multiplyMotionKeyFractions(a.z, b.y),
    ),
    y: subtractMotionKeyFractions(
      multiplyMotionKeyFractions(a.z, b.x),
      multiplyMotionKeyFractions(a.x, b.z),
    ),
    z: subtractMotionKeyFractions(
      multiplyMotionKeyFractions(a.x, b.y),
      multiplyMotionKeyFractions(a.y, b.x),
    ),
  };
}
