import type { IAutoMovieVector3 } from "@automovie/interface";
import { roundMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";

import { addScaled } from "./addScaled";
import { asVector } from "./asVector";
import type { Scalar } from "./Scalar";
import type { FractionVector } from "./FractionVector";

export function support(
  center: FractionVector,
  normal: FractionVector,
  radius: Scalar,
): IAutoMovieVector3 {
  return asVector(
    addScaled(center, normal, radius).map((p: Scalar): number =>
      roundMotionKeyFraction(p),
    ),
  );
}
