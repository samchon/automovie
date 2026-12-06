import type { AutoMovieEngineSparseQuadratic } from "../../../math/AutoMovieEngineSparseQuadratic";

/**
 * Validate a CSC pattern and copy it without values.
 *
 * @param matrix The CSC matrix whose pattern is bound.
 * @param triangular Whether rows must stay on or above the diagonal.
 * @returns The copied pattern with an empty value array.
 */
export function bindSparseQuadraticMatrix(
  matrix: AutoMovieEngineSparseQuadratic.IMatrix,
  triangular: boolean,
): AutoMovieEngineSparseQuadratic.IMatrix {
  if (
    !Number.isSafeInteger(matrix.rows) ||
    matrix.rows < 0 ||
    !Number.isSafeInteger(matrix.columns) ||
    matrix.columns < 0 ||
    matrix.start.length !== matrix.columns + 1 ||
    matrix.start[0] !== 0 ||
    matrix.start[matrix.columns] !== matrix.index.length
  )
    throw new Error("Invalid quadratic CSC dimensions.");
  for (let column = 0; column < matrix.columns; column++) {
    const end = matrix.start[column + 1]!;
    if (
      !Number.isSafeInteger(end) ||
      end < matrix.start[column]! ||
      end > matrix.index.length
    )
      throw new Error("Invalid quadratic CSC column.");
    const seen = new Set<number>();
    for (let at = matrix.start[column]!; at < end; at++) {
      const row = matrix.index[at]!;
      if (
        !Number.isSafeInteger(row) ||
        row < 0 ||
        row >= matrix.rows ||
        (triangular && row > column) ||
        seen.has(row)
      )
        throw new Error("Invalid quadratic CSC row.");
      seen.add(row);
    }
  }
  return {
    ...matrix,
    start: [...matrix.start],
    index: [...matrix.index],
    value: [],
  };
}
