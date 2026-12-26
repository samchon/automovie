import {
  roundMotionKeyFraction,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { IRegionPlace } from "./IRegionPlace";

/** An exact point with its rounded coordinates. */
export function regionPlace(
  x: IMotionKeyFraction,
  y: IMotionKeyFraction,
): IRegionPlace {
  return {
    x,
    y,
    near: { x: roundMotionKeyFraction(x), y: roundMotionKeyFraction(y) },
  };
}
