import type { IAutoMovieVector3 } from "@automovie/interface";

import { toMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";
import type { IFirstProjectilePlaneContactPlaneVector } from "./IFirstProjectilePlaneContactPlaneVector";

export function planeFirstProjectilePlaneContactVector(
  v: Readonly<IAutoMovieVector3>,
): IFirstProjectilePlaneContactPlaneVector {
  return {
    x: toMotionKeyFraction(v.x),
    y: toMotionKeyFraction(v.y),
    z: toMotionKeyFraction(v.z),
  };
}
