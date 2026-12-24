import { compareMotionKeyFractions } from "../exact-polynomials/motionKeyFraction";
import { type IPlane } from "./IPlane";
import { type IPoint } from "./IPoint";
import { dot } from "./dot";

export function side(plane: IPlane, point: IPoint): number {
  return compareMotionKeyFractions(dot(plane.normal, point), plane.offset);
}
