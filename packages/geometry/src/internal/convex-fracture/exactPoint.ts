import { type IAutoMovieVector3 } from "@automovie/interface";

import { toMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";
import { type IPoint } from "./IPoint";

export function exactPoint(point: IAutoMovieVector3): IPoint {
  return {
    x: toMotionKeyFraction(point.x),
    y: toMotionKeyFraction(point.y),
    z: toMotionKeyFraction(point.z),
  };
}
