import {
  inverse as inverseMatrix2,
} from "../../internal/matrix/matrix2";

/**
 * Closed-form arithmetic over row-major two-by-two matrices.
 *
 * Physics balance control and motion spline solvers share this owner so their
 * block inversions round identically.
 */
export namespace AutoMovieGeometryMatrix2 {
  /** Read-only two-by-two matrix as two rows of two entries. */
  export type Matrix = readonly [
    readonly [number, number],
    readonly [number, number],
  ];

  /** Fresh mutable two-by-two matrix as two rows of two entries. */
  export type MutableMatrix = [[number, number], [number, number]];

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
    return inverseMatrix2(matrix);
  }
}
