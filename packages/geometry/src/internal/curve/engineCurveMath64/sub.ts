import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";

/** Subtract two vectors of the same chart and units. */
export function sub(
  a: readonly number[],
  b: readonly number[],
): AutoMovieVector3Tuple {
  return AutoMovieGeometrySolidVector.sub(
    a as Readonly<AutoMovieVector3Tuple>,
    b as Readonly<AutoMovieVector3Tuple>,
  );
}
