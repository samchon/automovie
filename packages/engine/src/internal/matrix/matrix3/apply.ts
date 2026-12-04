import { AutoMovieEngineMath } from "../../../math/AutoMovieEngineMath";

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
