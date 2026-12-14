import type {
  AutoMovieBernsteinPolynomial64,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { clone } from "../curve/engineCurveMath64/clone";
import { mix } from "../curve/engineCurveMath64/mix";

/**
 * Split a nonempty vector polynomial at one parameter by De Casteljau's
 * algorithm, preserving exact endpoint restrictions at t=0 and t=1.
 */
export function splitBernsteinVector(
  c: readonly AutoMovieVector3Tuple[],
  t: number,
): [AutoMovieBernsteinPolynomial64, AutoMovieBernsteinPolynomial64] {
  if (t === 0)
    return [
      c.map((): AutoMovieVector3Tuple => clone(c[0]!)),
      c.map(clone),
    ];
  if (t === 1)
    return [
      c.map(clone),
      c.map((): AutoMovieVector3Tuple => clone(c.at(-1)!)),
    ];
  let row: AutoMovieBernsteinPolynomial64 = c.map(clone);
  const a: AutoMovieBernsteinPolynomial64 = [clone(row[0]!)],
    b: AutoMovieBernsteinPolynomial64 = [clone(row.at(-1)!)];
  while (row.length > 1) {
    row = row
      .slice(0, -1)
      .map(
        (p: AutoMovieVector3Tuple, i: number): AutoMovieVector3Tuple =>
          mix(p, row[i + 1]!, t),
      );
    a.push(clone(row[0]!));
    b.push(clone(row.at(-1)!));
  }
  return [a, b.reverse()];
}
