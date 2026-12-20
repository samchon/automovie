import type { AutoMovieGeometrySparseQuadratic } from "../../../math/optimization/AutoMovieGeometrySparseQuadratic";

/**
 * Test whether a CSC matrix keeps a bound pattern.
 *
 * @param pattern The bound pattern.
 * @param matrix The matrix supplied with a problem.
 * @returns Whether dimensions, column starts and row indices agree and one
 * value fills each slot.
 */
export function matchesSparseQuadraticPattern(
  pattern: AutoMovieGeometrySparseQuadratic.IMatrix,
  matrix: AutoMovieGeometrySparseQuadratic.IMatrix,
): boolean {
  const patternStart: readonly number[] = pattern.start;
  const matrixStart: readonly number[] = matrix.start;
  const patternIndex: readonly number[] = pattern.index;
  const matrixIndex: readonly number[] = matrix.index;
  if (
    matrix.rows !== pattern.rows ||
    matrix.columns !== pattern.columns ||
    matrix.value.length !== patternIndex.length ||
    matrixIndex.length !== patternIndex.length ||
    matrixStart.length !== patternStart.length
  )
    return false;
  for (let i: number = 0; i < patternStart.length; i++)
    if (patternStart[i] !== matrixStart[i]) return false;
  for (let i: number = 0; i < patternIndex.length; i++)
    if (patternIndex[i] !== matrixIndex[i]) return false;
  return true;
}
