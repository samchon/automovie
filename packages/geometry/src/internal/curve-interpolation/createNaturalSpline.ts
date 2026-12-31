import type { INaturalSplineSpans } from "./INaturalSplineSpans";

/**
 * Solve a natural cubic spline's knot curvatures.
 *
 * Solves the strictly diagonally dominant tridiagonal system of interior knots
 * by the Thomas algorithm with zero end curvatures. Fewer than two knots have
 * no interior intervals and return zero curvatures; repeated adjacent knots
 * (`h = 0`) are outside the strictly increasing precondition and produce `NaN`.
 *
 * @param retainTangents Keep span tangents for repeated probes. Outline
 *   publications carry only the three knot arrays in their data contract.
 * @reference [Burden and Faires, Numerical Analysis](https://doi.org/10.1007/978-0-387-21696-6): natural cubic spline tridiagonal system and Thomas elimination
 */
export function createNaturalSpline(
  coordinates: readonly number[],
  samples: readonly number[],
  retainTangents: boolean = true,
): INaturalSplineSpans {
  const xs: number[] = Array.from(coordinates);
  const ys: number[] = Array.from(samples);
  const n: number = xs.length;
  const diagonal: number[] = new Array<number>(n).fill(1);
  const upper: number[] = new Array<number>(n).fill(0);
  // Store each secant once, then turn it into a left tangent in place.
  // Back substitution overwrites the right-hand side with the curvatures.
  const curvatures: number[] = new Array<number>(n).fill(0);
  const leftTangents: number[] = new Array<number>(Math.max(0, n - 1));
  for (let i: number = 0; i + 1 < n; ++i) {
    const width: number = xs[i + 1]! - xs[i]!;
    leftTangents[i] = (ys[i + 1]! - ys[i]!) / width;
    if (i === 0) continue;
    const previous: number = xs[i]! - xs[i - 1]!;
    const multiplier: number = previous / diagonal[i - 1]!;
    diagonal[i] = 2 * (previous + width) - multiplier * upper[i - 1]!;
    upper[i] = width;
    curvatures[i] =
      6 * (leftTangents[i]! - leftTangents[i - 1]!) - multiplier * curvatures[i - 1]!;
  }
  for (let i: number = n - 2; i >= 0; --i) {
    const width: number = i === 0 ? xs[1]! - xs[0]! : upper[i]!;
    const next: number = curvatures[i + 1]!;
    if (i > 0) curvatures[i] = (curvatures[i]! - width * next) / diagonal[i]!;
    if (retainTangents)
      leftTangents[i] = leftTangents[i]! - (width * (2 * curvatures[i]! + next)) / 6;
  }
  return retainTangents
    ? { xs, ys, curvatures, leftTangents }
    : { xs, ys, curvatures };
}
