import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { clone } from "../curve/engineCurveMath64/clone";
import { evaluateCubicScalar } from "./evaluateCubicScalar";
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
  if (c.length === 4) {
    // The same blends in the same order, without copying the controls.
    const [p, q, r, s] = c as readonly [
      AutoMovieVector3Tuple,
      AutoMovieVector3Tuple,
      AutoMovieVector3Tuple,
      AutoMovieVector3Tuple,
    ];
    return [
      evaluateCubicScalar(p[0], q[0], r[0], s[0], t),
      evaluateCubicScalar(p[1], q[1], r[1], s[1], t),
      evaluateCubicScalar(p[2], q[2], r[2], s[2], t),
    ];
  }
  const row: AutoMovieVector3Tuple[] = c.map(clone);
  for (let length: number = row.length; length > 1; --length)
    interpolateBernsteinRow(row, length, t);
  return row[0]!;
}
