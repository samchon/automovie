import type { AutoMovieEngineSparseQuadratic } from "../../../math/AutoMovieEngineSparseQuadratic";

/**
 * Test whether a CSC matrix keeps a bound pattern.
 *
 * @param pattern The bound pattern.
 * @param matrix The matrix supplied with a problem.
 * @returns Whether dimensions, column starts and row indices agree and one
 * value fills each slot.
 */
export function matchesSparseQuadraticPattern(
  pattern: AutoMovieEngineSparseQuadratic.IMatrix,
  matrix: AutoMovieEngineSparseQuadratic.IMatrix,
): boolean {
  return (
    matrix.rows === pattern.rows &&
    matrix.columns === pattern.columns &&
    matrix.value.length === pattern.index.length &&
    matrix.index.length === pattern.index.length &&
    matrix.start.length === pattern.start.length &&
    pattern.start.every((v, i) => v === matrix.start[i]) &&
    pattern.index.every((v, i) => v === matrix.index[i])
  );
}
