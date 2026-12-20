import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";

/** Multiply every component by a scalar. */
export function scale(
  a: readonly number[],
  n: number,
): AutoMovieVector3Tuple {
  return AutoMovieGeometrySolidVector.scale(
    a as Readonly<AutoMovieVector3Tuple>,
    n,
  );
}
