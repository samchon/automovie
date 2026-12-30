import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { clone } from "../curve/engineCurveMath64/clone";
import { interpolateBernsteinRow } from "./interpolateBernsteinRow";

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
  const row: AutoMovieVector3Tuple[] = c.map(clone);
  for (let length: number = row.length; length > 1; --length)
    interpolateBernsteinRow(row, length, t);
  return row[0]!;
}
