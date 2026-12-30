import type {
  AutoMovieBernsteinPolynomial64,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { clone } from "../curve/engineCurveMath64/clone";

/** Raise each vector coordinate to one common Bernstein degree. */
export function elevateBernsteinVector(
  c: readonly AutoMovieVector3Tuple[],
  degree: number,
): AutoMovieBernsteinPolynomial64 {
  if (degree < c.length - 1)
    throw new Error("Degree reduction is not an elevation");
  const out: AutoMovieBernsteinPolynomial64 = c.map(clone);
  for (let n: number = c.length; n <= degree; ++n) {
    out.push(clone(out[n - 1]!));
    for (let i: number = n - 1; i >= 1; --i) {
      const alpha: number = i / n;
      const previous: AutoMovieVector3Tuple = out[i - 1]!;
      const current: AutoMovieVector3Tuple = out[i]!;
      for (let axis: number = 0; axis < 3; ++axis)
        current[axis] = alpha * previous[axis]! + (1 - alpha) * current[axis]!;
    }
  }
  return out;
}
