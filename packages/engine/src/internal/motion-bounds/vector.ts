import type { IAutoMovieVector3 } from "@automovie/interface";

import { toMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";
import type { FractionVector } from "./FractionVector";

export function vector(p: IAutoMovieVector3): FractionVector {
  return [
    toMotionKeyFraction(p.x),
    toMotionKeyFraction(p.y),
    toMotionKeyFraction(p.z),
  ];
}
