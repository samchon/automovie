import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

/** Differentiate a vector divided by its length. */
export function normalizedDerivative(
  unit: IAutoMovieVector3,
  derivative: IAutoMovieVector3,
  length: number,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.subtract(
      derivative,
      AutoMovieEngineVector3.scale(
        unit,
        AutoMovieEngineVector3.dot(unit, derivative),
      ),
    ),
    1 / length,
  );
}
