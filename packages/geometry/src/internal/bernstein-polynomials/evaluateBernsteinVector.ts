import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { clone } from "../curve/engineCurveMath64/clone";
import { mix } from "../curve/engineCurveMath64/mix";

/**
 * Evaluate nonempty vector Bernstein coefficients by de Casteljau's
 * algorithm, with copied exact endpoints.
 */
export function evaluateBernsteinVector(
  c: readonly AutoMovieVector3Tuple[],
  t: number,
): AutoMovieVector3Tuple {
  if (t === 0) return clone(c[0]!);
  if (t === 1) return clone(c.at(-1)!);
  let row: AutoMovieVector3Tuple[] = c.map(clone);
  while (row.length > 1)
    row = row
      .slice(0, -1)
      .map(
        (a: AutoMovieVector3Tuple, i: number): AutoMovieVector3Tuple =>
          mix(a, row[i + 1]!, t),
      );
  return row[0]!;
}
