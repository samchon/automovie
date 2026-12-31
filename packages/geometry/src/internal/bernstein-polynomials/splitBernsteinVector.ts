import type {
  AutoMovieBernsteinPolynomial64,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { clone } from "../curve/engineCurveMath64/clone";
import { interpolateBernsteinRow } from "./interpolateBernsteinRow";

/**
 * Split a nonempty vector polynomial at one parameter by De Casteljau's
 * algorithm, preserving exact endpoint restrictions at t=0 and t=1.
 */
export function splitBernsteinVector(
  c: readonly AutoMovieVector3Tuple[],
  t: number,
): [AutoMovieBernsteinPolynomial64, AutoMovieBernsteinPolynomial64] {
  const right: AutoMovieBernsteinPolynomial64 = c.map(clone);
  if (t === 0 || t === 1) {
    const end: AutoMovieVector3Tuple = t === 0 ? right[0]! : right.at(-1)!;
    const constant: AutoMovieBernsteinPolynomial64 = right.map(() => clone(end));
    return t === 0 ? [constant, right] : [right, constant];
  }
  // Each reduction leaves the last active control in its final right-hand slot.
  const left: AutoMovieBernsteinPolynomial64 = [clone(right[0]!)];
  for (let n: number = right.length; n > 1; --n) {
    interpolateBernsteinRow(right, n, t);
    left.push(clone(right[0]!));
  }
  return [left, right];
}
