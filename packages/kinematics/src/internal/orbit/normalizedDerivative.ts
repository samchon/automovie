import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "@automovie/geometry";

/** Differentiate a vector divided by its length. */
export function normalizedDerivative(
  unit: IAutoMovieVector3,
  derivative: IAutoMovieVector3,
  length: number,
): IAutoMovieVector3 {
  return AutoMovieGeometryVector3.scale(
    AutoMovieGeometryVector3.subtract(
      derivative,
      AutoMovieGeometryVector3.scale(
        unit,
        AutoMovieGeometryVector3.dot(unit, derivative),
      ),
    ),
    1 / length,
  );
}
