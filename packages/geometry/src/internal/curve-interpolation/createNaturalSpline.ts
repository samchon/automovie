import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";

/**
 * Solve a natural cubic spline's knot curvatures.
 *
 * Solves the strictly diagonally dominant tridiagonal system of interior knots
 * by the Thomas algorithm with zero end curvatures. Fewer than two knots have
 * no interior intervals and return zero curvatures; repeated adjacent knots
 * (`h = 0`) are outside the strictly increasing precondition and produce `NaN`.
 *
 * @reference [Burden and Faires, Numerical Analysis](https://doi.org/10.1007/978-0-387-21696-6): natural cubic spline tridiagonal system and Thomas elimination
 */
export function createNaturalSpline(
  xs: readonly number[],
  ys: readonly number[],
): IAutoMovieNaturalCubicSpline {
  const n: number = xs.length;
  const diagonal: number[] = new Array<number>(n).fill(1);
  const upper: number[] = new Array<number>(n).fill(0);
  const right: number[] = new Array<number>(n).fill(0);
  for (let i: number = 1; i + 1 < n; i++) {
    const h0: number = xs[i]! - xs[i - 1]!;
    const h1: number = xs[i + 1]! - xs[i]!;
    const m: number = h0 / diagonal[i - 1]!;
    diagonal[i] = 2 * (h0 + h1) - m * upper[i - 1]!;
    upper[i] = h1;
    right[i] =
      6 * ((ys[i + 1]! - ys[i]!) / h1 - (ys[i]! - ys[i - 1]!) / h0) -
      m * right[i - 1]!;
  }
  const curvatures: number[] = new Array<number>(n).fill(0);
  for (let i: number = n - 2; i >= 1; i--)
    curvatures[i] =
      (right[i]! - upper[i]! * curvatures[i + 1]!) / diagonal[i]!;
  return { xs, ys, curvatures };
}
