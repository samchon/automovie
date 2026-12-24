import { type IAutoMovieVector3 } from "@automovie/interface";

import { roundMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";
import { type IPoint } from "./IPoint";

export function roundedPoint(point: IPoint): IAutoMovieVector3 {
  return {
    x: roundMotionKeyFraction(point.x),
    y: roundMotionKeyFraction(point.y),
    z: roundMotionKeyFraction(point.z),
  };
}
