import type { AutoMovieEngineMatrix2 } from "../../../math/AutoMovieEngineMatrix2";

type Matrix = AutoMovieEngineMatrix2.Matrix;

type MutableMatrix = AutoMovieEngineMatrix2.MutableMatrix;

/**
 * Invert a two-by-two matrix by its adjugate over its determinant.
 *
 * The input is only read. The result is fresh. This performs no conditioning
 * check or refusal: a singular matrix divides by zero and yields nonfinite
 * entries, so callers that need a refusal check the determinant first.
 *
 * @param matrix Rows of the matrix to invert.
 * @returns The inverse's rows.
 */
export function inverse(matrix: Matrix): MutableMatrix {
  // EJML UnrolledInverseFromMinor_DDRM.inv, l.113: unrolled minors with one
  // shared determinant, matching the inversions this replaced.
  const determinant: number =
    matrix[0][0] * matrix[1][1] - matrix[0][1] * matrix[1][0];
  return [
    [matrix[1][1] / determinant, -matrix[0][1] / determinant],
    [-matrix[1][0] / determinant, matrix[0][0] / determinant],
  ];
}
