import { prepareDenseSolverPair } from "./prepareDenseSolverPair";

/**
 * Factor a square matrix once for repeated right sides by partial-pivot
 * Gaussian elimination.
 *
 * The solver replays the row order and factors on a copy of each right side,
 * with arithmetic identical to an augmented solve. It owns a copy of the
 * coefficients, so a later edit of `rows` needs a new preparation. Returns null
 * when a pivot is no greater than what rounding leaves of zero. That is no rank
 * certificate.
 */
export function prepareDenseSolver(
  rows: readonly (readonly number[])[],
): ((right: readonly number[]) => number[]) | null {
  return prepareDenseSolverPair(rows)?.solve ?? null;
}
