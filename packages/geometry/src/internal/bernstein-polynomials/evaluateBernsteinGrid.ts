import type {
  AutoMovieBernsteinGrid64,
  AutoMovieBernsteinPolynomial64,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { clone } from "../curve/engineCurveMath64/clone";
import { evaluateBernsteinVector } from "./evaluateBernsteinVector";
import { interpolateBernsteinRow } from "./interpolateBernsteinRow";

/**
 * Evaluate the outer grid parameter while retaining the complete cross-path
 * coefficients.
 */
export function evaluateBernsteinGrid(
  g: AutoMovieBernsteinGrid64,
  t: number,
): AutoMovieBernsteinPolynomial64 {
  if (t === 0 || g.length === 1) return g[0]!.map(clone);
  if (t === 1) return g[g.length - 1]!.map(clone);
  if (g.length === 4)
    return g[0]!.map(
      (p: AutoMovieVector3Tuple, i: number): AutoMovieVector3Tuple =>
        evaluateBernsteinVector([p, g[1]![i]!, g[2]![i]!, g[3]![i]!], t),
    );
  // Reuse the same de Casteljau column for every cross-path coefficient.
  const column: AutoMovieVector3Tuple[] = Array.from(
    { length: g.length },
    (): AutoMovieVector3Tuple => [0, 0, 0],
  );
  const result: AutoMovieBernsteinPolynomial64 = [];
  for (let i: number = 0; i < g[0]!.length; ++i) {
    for (let j: number = 0; j < g.length; ++j) {
      const source: AutoMovieVector3Tuple = g[j]![i]!;
      const target: AutoMovieVector3Tuple = column[j]!;
      target[0] = source[0];
      target[1] = source[1];
      target[2] = source[2];
    }
    for (let length: number = g.length; length > 1; --length)
      interpolateBernsteinRow(column, length, t);
    result.push(clone(column[0]!));
  }
  return result;
}
