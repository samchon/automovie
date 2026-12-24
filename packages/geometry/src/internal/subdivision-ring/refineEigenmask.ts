import { solveDenseSystem } from "../dense-linear-algebra/solveDenseSystem";
import { normalise } from "./normalise";
import { subdivisionRingEigenbasisDot } from "./subdivisionRingEigenbasisDot";

/**
 * Bring a mask near a left eigenvector of a matrix onto it, at unit length.
 *
 * Rayleigh quotient iteration: each step solves with the matrix shifted by the
 * mask's own eigenvalue estimate. The steps end when the residual stops falling
 * or the shifted matrix has no pivot left. Where two eigenvectors fall together,
 * the mask is found to about the square root of the rounding.
 *
 * @reference Trefethen and Bau 1997, Numerical Linear Algebra, lecture 27,
 *   algorithm 27.3.
 */
export function refineEigenmask(
  mask: readonly number[],
  matrix: readonly (readonly number[])[],
): number[] {
  let settled: number[] = normalise(mask);
  let { value, residual } = estimate(settled);
  for (;;) {
    const shift: number = value;
    const solved: number[] | null = solveDenseSystem(
      settled.map((_: number, j: number): number[] =>
        matrix.map(
          (row: readonly number[], i: number): number =>
            row[j]! - (i === j ? shift : 0),
        ),
      ),
      settled,
    );
    if (solved === null) return settled;
    const unit: number[] = normalise(solved);
    const next: number[] =
      subdivisionRingEigenbasisDot(unit, settled) < 0
        ? unit.map((x: number): number => -x)
        : unit;
    const reached = estimate(next);
    if (!(reached.residual < residual)) return settled;
    settled = next;
    ({ value, residual } = reached);
  }

  /** The Rayleigh quotient of a unit mask, and how far the mask is from an eigenvector. */
  function estimate(w: readonly number[]): { value: number; residual: number } {
    const image: number[] = w.map((_: number, j: number): number =>
      matrix.reduce(
        (sum: number, row: readonly number[], i: number): number =>
          sum + w[i]! * row[j]!,
        0,
      ),
    );
    const quotient: number = subdivisionRingEigenbasisDot(image, w);
    const off: number[] = image.map(
      (x: number, j: number): number => x - quotient * w[j]!,
    );
    return {
      value: quotient,
      residual: Math.sqrt(subdivisionRingEigenbasisDot(off, off)),
    };
  }
}
