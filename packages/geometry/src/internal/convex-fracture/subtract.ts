import { subtractMotionKeyFractions } from "../exact-polynomials/motionKeyFraction";
import { type IPoint } from "./IPoint";

export function subtract(a: IPoint, b: IPoint): IPoint {
  return {
    x: subtractMotionKeyFractions(a.x, b.x),
    y: subtractMotionKeyFractions(a.y, b.y),
    z: subtractMotionKeyFractions(a.z, b.z),
  };
}
