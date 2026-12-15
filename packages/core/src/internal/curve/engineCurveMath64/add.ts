import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieCoreSolidVector } from "../../../geometry/solid/AutoMovieCoreSolidVector";

/** Add two vectors of the same chart and units. */
export function add(
  a: readonly number[],
  b: readonly number[],
): AutoMovieVector3Tuple {
  return AutoMovieCoreSolidVector.add(
    a as Readonly<AutoMovieVector3Tuple>,
    b as Readonly<AutoMovieVector3Tuple>,
  );
}
