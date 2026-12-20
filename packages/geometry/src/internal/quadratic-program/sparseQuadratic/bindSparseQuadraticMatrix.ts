import type { AutoMovieGeometrySparseQuadratic } from "../../../math/optimization/AutoMovieGeometrySparseQuadratic";

/**
 * Validate a CSC pattern and copy it without values.
 *
 * @param matrix The CSC matrix whose pattern is bound.
 * @param triangular Whether rows must stay on or above the diagonal.
 * @returns The copied pattern with an empty value array.
 */
export function bindSparseQuadraticMatrix(
  matrix: AutoMovieGeometrySparseQuadratic.IMatrix,
  triangular: boolean,
): AutoMovieGeometrySparseQuadratic.IMatrix {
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
  const seen: Int32Array = new Int32Array(matrix.rows).fill(-1);
  for (let column: number = 0; column < matrix.columns; column++) {
    const start: number = matrix.start[column]!;
    const end: number = matrix.start[column + 1]!;
    if (
      !Number.isSafeInteger(end) ||
      end < start ||
      end > matrix.index.length
    )
      throw new Error("Invalid quadratic CSC column.");
    for (let at: number = start; at < end; at++) {
      const row: number = matrix.index[at]!;
      if (
        !Number.isSafeInteger(row) ||
        row < 0 ||
        row >= matrix.rows ||
        (triangular && row > column) ||
        seen[row] === column
      )
        throw new Error("Invalid quadratic CSC row.");
      seen[row] = column;
    }
  }
  return {
    ...matrix,
    start: [...matrix.start],
    index: [...matrix.index],
    value: [],
  };
}
