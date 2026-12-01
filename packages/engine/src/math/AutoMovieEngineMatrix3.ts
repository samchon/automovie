import { AutoMovieEngineMath } from "./AutoMovieEngineMath";

/**
 * Finite row-major 3-by-3 algebra for original-design numerical consumers.
 * These arrays use row-major order, unlike the scene Matrix4 column convention.
 * Operations copy their outputs and throw on malformed or unrepresentable data,
 * except {@link determinantOfRows}, which leaves refusal to its caller.
 */
export namespace AutoMovieEngineMatrix3 {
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
    return (
      rows[0]![0]! *
        (rows[1]![1]! * rows[2]![2]! - rows[1]![2]! * rows[2]![1]!) -
      rows[0]![1]! *
        (rows[1]![0]! * rows[2]![2]! - rows[1]![2]! * rows[2]![0]!) +
      rows[0]![2]! * (rows[1]![0]! * rows[2]![1]! - rows[1]![1]! * rows[2]![0]!)
    );
  }

  /**
   * Build the row-major matrix that crosses the supplied vector with another
   * vector.
   *
   * Provide three finite Cartesian coordinates. The result is a fresh
   * nine-element matrix. A wrong length throws.
   */
  export function skew(vector: readonly number[]): number[] {
    if (vector.length !== 3)
      throw new Error(
        "matrix3: three-coordinate cross-product operand required",
      );
    return [
      0,
      -vector[2]!,
      vector[1]!,
      vector[2]!,
      0,
      -vector[0]!,
      -vector[1]!,
      vector[0]!,
      0,
    ];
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
    if (left.length !== 9 || right.length !== 9)
      throw new Error("matrix3: two complete row-major matrices required");
    const result: number[] = new Array<number>(9).fill(0);
    for (let row: number = 0; row < 3; row++) {
      for (let column: number = 0; column < 3; column++) {
        for (let at: number = 0; at < 3; at++) {
          const term: number = left[3 * row + at]! * right[3 * at + column]!;
          result[3 * row + column] += term;
          // Products and sums of finite entries can overflow binary64.
          if (
            AutoMovieEngineMath.overflowsBinary64(term) ||
            AutoMovieEngineMath.overflowsBinary64(result[3 * row + column]!)
          )
            throw new Error("matrix3: product is not representable");
        }
      }
    }
    return result;
  }

  /**
   * Swap rows and columns of a row-major three-by-three matrix.
   *
   * Provide nine finite entries. The result is a fresh array. A wrong length
   * throws.
   */
  export function transpose(matrix: readonly number[]): number[] {
    if (matrix.length !== 9)
      throw new Error("matrix3: complete row-major matrix required");
    return [
      matrix[0]!,
      matrix[3]!,
      matrix[6]!,
      matrix[1]!,
      matrix[4]!,
      matrix[7]!,
      matrix[2]!,
      matrix[5]!,
      matrix[8]!,
    ];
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
    if (matrix.length !== 9 || vector.length !== 3)
      throw new Error(
        "matrix3: complete matrix and three-coordinate vector required",
      );
    const result: [number, number, number] = [0, 0, 0];
    for (let row: number = 0; row < 3; row++)
      for (let at: number = 0; at < 3; at++) {
        const term: number = matrix[3 * row + at]! * vector[at]!;
        result[row] += term;
        if (
          AutoMovieEngineMath.overflowsBinary64(term) ||
          AutoMovieEngineMath.overflowsBinary64(result[row])
        )
          throw new Error("matrix3: vector product is not representable");
      }
    return result;
  }
}
