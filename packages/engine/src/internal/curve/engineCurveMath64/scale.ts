import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieEngineSolidVector } from "../../../geometry/AutoMovieEngineSolidVector";

/** Multiply every component by a scalar. */
export function scale(
  a: readonly number[],
  n: number,
): AutoMovieVector3Tuple {
  return AutoMovieEngineSolidVector.scale(
    a as Readonly<AutoMovieVector3Tuple>,
    n,
  );
}
