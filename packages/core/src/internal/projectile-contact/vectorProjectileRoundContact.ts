import type { IAutoMovieVector3 } from "@automovie/interface";

import { toMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";
import type { ProjectileRoundContactExactVector } from "./ProjectileRoundContactExactVector";

export function vectorProjectileRoundContact(
  value: IAutoMovieVector3,
): ProjectileRoundContactExactVector {
  return [
    toMotionKeyFraction(value.x),
    toMotionKeyFraction(value.y),
    toMotionKeyFraction(value.z),
  ];
}
