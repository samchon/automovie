import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieCoreSolidVector } from "../../../geometry/solid/AutoMovieCoreSolidVector";

/** Multiply every component by a scalar. */
export function scale(
  a: readonly number[],
  n: number,
): AutoMovieVector3Tuple {
  return AutoMovieCoreSolidVector.scale(
    a as Readonly<AutoMovieVector3Tuple>,
    n,
  );
}
