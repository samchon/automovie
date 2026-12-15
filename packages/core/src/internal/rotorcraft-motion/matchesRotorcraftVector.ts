import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieCoreVector3 as V } from "../../math/algebra/AutoMovieCoreVector3";

/** Compare cubic states within binary64 evaluation error. */
export function matchesRotorcraftVector(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  gap: number,
): boolean {
  return gap <= 32 * Number.EPSILON * Math.max(1, V.length(a), V.length(b));
}
