import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";

/** Differentiate a vector divided by its length. */
export function normalizedDerivative(
  unit: IAutoMovieVector3,
  derivative: IAutoMovieVector3,
  length: number,
): IAutoMovieVector3 {
  return AutoMovieCoreVector3.scale(
    AutoMovieCoreVector3.subtract(
      derivative,
      AutoMovieCoreVector3.scale(
        unit,
        AutoMovieCoreVector3.dot(unit, derivative),
      ),
    ),
    1 / length,
  );
}
