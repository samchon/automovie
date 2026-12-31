import type {
  AutoMovieBernsteinPolynomial64,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { scale } from "../curve/engineCurveMath64/scale";
import { binomialRow } from "./binomialRow";
import { scaleBernsteinVector } from "./scaleBernsteinVector";

/** Multiply each vector coordinate by a scalar Bernstein polynomial. */
export function multiplyBernsteinVector(
  a: readonly number[],
  b: readonly AutoMovieVector3Tuple[],
): AutoMovieBernsteinPolynomial64 {
  const m: number = a.length - 1;
  const n: number = b.length - 1;
  if (m === 0) return scaleBernsteinVector(b, a[0]!);
  if (n === 0) {
    const point: AutoMovieVector3Tuple = b[0]!;
    return a.map((value: number): AutoMovieVector3Tuple => scale(point, value));
  }
  const binM: Float64Array = binomialRow(m);
  const binN: Float64Array = n === m ? binM : binomialRow(n);
  const divisors: Float64Array = binomialRow(m + n);
  const out: AutoMovieVector3Tuple[] = new Array<AutoMovieVector3Tuple>(m + n + 1);
  for (let k: number = 0; k <= m + n; ++k) {
    const denom: number = divisors[k]!;
    let sx: number = 0;
    let sy: number = 0;
    let sz: number = 0;
    const start: number = Math.max(0, k - n);
    const end: number = Math.min(m, k);
    for (let i: number = start; i <= end; ++i) {
      const weight: number = ((binM[i]! * binN[k - i]!) / denom) * a[i]!;
      const p: AutoMovieVector3Tuple = b[k - i]!;
      sx += weight * p[0];
      sy += weight * p[1];
      sz += weight * p[2];
    }
    out[k] = [sx, sy, sz];
  }
  return out;
}
