import { eliminateDenseRows } from "./eliminateDenseRows";
import { prepareBackSubstituteDense } from "./prepareBackSubstituteDense";

/**
 * Factor a square matrix once for repeated right sides of it and of its transpose, by
 * partial-pivot Gaussian elimination.
 *
 * With `P A = L U`, `A x = b` is `L y = P b`, `U x = y`, and `A^T x = b` is `U^T y = b`,
 * `L^T z = y`, `x = P^T z`. Both solvers own a copy of the coefficients, so a later edit
 * of `rows` needs a new preparation. Returns null when a pivot is no greater than what
 * rounding leaves of zero. That is no rank certificate.
 */
export function prepareDenseSolverPair(rows: readonly (readonly number[])[]): {
  solve: (right: readonly number[]) => number[];
  solveTransposed: (right: readonly number[]) => number[];
} | null {
  const size: number = rows.length;
  const matrix: number[][] = rows.map((row: readonly number[]): number[] => [
    ...row,
  ]);
  const order: number[] = rows.map((_, index: number): number => index);
  if (!eliminateDenseRows(matrix, size, order)) return null;
  const substitute: ReturnType<typeof prepareBackSubstituteDense> =
    prepareBackSubstituteDense(matrix);
  return { solve, solveTransposed };

  /** Replays the row order and the factors, with arithmetic identical to an augmented solve. */
  function solve(right: readonly number[]): number[] {
    const column: number[] = order.map((from: number): number => right[from]!);
    for (let index: number = 0; index < size; ++index)
      for (let row: number = index + 1; row < size; ++row)
        column[row]! -= matrix[row]![index]! * column[index]!;
    return substitute(column, column);
  }

  function solveTransposed(right: readonly number[]): number[] {
    const column: number[] = [...right];
    for (let index: number = 0; index < size; ++index) {
      const upper: readonly number[] = matrix[index]!;
      column[index] = column[index]! / upper[index]!;
      for (let row: number = index +
        1; row < size; ++row)
        column[row]! -= upper[row]! * column[index]!;
    }
    for (let index: number = size - 1; index > 0; --index) {
      const lower: readonly number[] = matrix[index]!;
      for (let row: number = 0; row < index; ++row)
        column[row]! -= lower[row]! * column[index]!;
    }
    const solution: number[] = new Array<number>(size);
    for (const [index, from] of order.entries())
      solution[from] =
      column[index]!;
    return solution;
  }
}
