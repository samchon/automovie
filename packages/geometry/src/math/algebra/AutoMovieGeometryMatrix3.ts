import * as matrix3 from "../../internal/matrix/matrix3";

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
   * Expand along the first row in a fixed order. Extreme products and
   * cancellation near zero use exact dyadic minors rounded once. Conditioning
   * and near-zero refusal stay with the caller.
   *
   * @param rows Three rows of at least three entries each.
   * @returns The determinant in the product of the entries' units.
   */
  export function determinantOfRows(
    rows: readonly (readonly number[])[],
  ): number {
    return matrix3.determinantOfRows(rows);
  }

  /**
   * Build the row-major matrix that crosses the supplied vector with another
   * vector.
   *
   * Provide three finite Cartesian coordinates. The result is a fresh
   * nine-element matrix. A wrong length throws.
   */
  export function skew(vector: readonly number[]): number[] {
    return matrix3.skew(vector);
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
    return matrix3.multiply(left, right);
  }

  /**
   * Swap rows and columns of a row-major three-by-three matrix.
   *
   * Provide nine finite entries. The result is a fresh array. A wrong length
   * throws.
   */
  export function transpose(matrix: readonly number[]): number[] {
    return matrix3.transpose(matrix);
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
    return matrix3.apply(matrix, vector);
  }
}
