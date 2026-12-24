import { addMotionKeyFractions } from "../exact-polynomials/motionKeyFraction";
import { type IPoint } from "./IPoint";

export function add(a: IPoint, b: IPoint): IPoint {
  return {
    x: addMotionKeyFractions(a.x, b.x),
    y: addMotionKeyFractions(a.y, b.y),
    z: addMotionKeyFractions(a.z, b.z),
  };
}
