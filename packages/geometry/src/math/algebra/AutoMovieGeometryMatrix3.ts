import {
  apply as applyMatrix3,
  determinantOfRows as determinantOfRowsMatrix3,
  multiply as multiplyMatrix3,
  skew as skewMatrix3,
  transpose as transposeMatrix3,
} from "../../internal/matrix/matrix3";

/**
 * Finite row-major 3-by-3 algebra for original-design numerical consumers.
 * These arrays use row-major order, unlike the scene Matrix4 column convention.
 * Operations copy their outputs and throw on malformed or unrepresentable data,
 * except {@link determinantOfRows}, which leaves refusal to its caller.
 */
export namespace AutoMovieGeometryMatrix3 {
  /**
   * Compute the determinant of a three-by-three matrix given as three rows.
   *
   * The first row's cofactor expansion is evaluated in one fixed order, so
   * every caller rounds identically, including Cramer's-rule solvers that
   * replace one column. The rows are only read. Nothing is validated: a missing
   * entry, a nonfinite entry or overflow propagates through binary64
   * arithmetic, and conditioning or near-zero refusal stays with the caller.
   *
   * @param rows Three rows of at least three entries each.
   * @returns The determinant in the product of the entries' units.
   */
  export function determinantOfRows(
    rows: readonly (readonly number[])[],
  ): number {
    return determinantOfRowsMatrix3(rows);
  }

  /**
   * Build the row-major matrix that crosses the supplied vector with another
   * vector.
   *
   * Provide three finite Cartesian coordinates. The result is a fresh
   * nine-element matrix. A wrong length throws.
   */
  export function skew(vector: readonly number[]): number[] {
    return skewMatrix3(vector);
  }

  /**
   * Multiply two row-major three-by-three matrices into a fresh matrix.
   *
   * Provide nine finite entries per operand. Products and partial sums follow
   * binary64 arithmetic. A wrong length or an overflowing product or partial
   * sum throws.
   */
  export function multiply(
    left: readonly number[],
    right: readonly number[],
  ): number[] {
    return multiplyMatrix3(left, right);
  }

  /**
   * Swap rows and columns of a row-major three-by-three matrix.
   *
   * Provide nine finite entries. The result is a fresh array. A wrong length
   * throws.
   */
  export function transpose(matrix: readonly number[]): number[] {
    return transposeMatrix3(matrix);
  }

  /**
   * Apply a row-major three-by-three matrix to a column vector.
   *
   * Provide nine finite matrix entries and three finite vector entries. The
   * result is a fresh Cartesian tuple. A wrong length or an overflowing product
   * or partial sum throws.
   */
  export function apply(
    matrix: readonly number[],
    vector: readonly number[],
  ): [number, number, number] {
    return applyMatrix3(matrix, vector);
  }
}
