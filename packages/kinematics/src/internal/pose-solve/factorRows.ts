/**
 * Factor a symmetric matrix by Cholesky and leave out each row that repeats earlier ones.
 *
 * A row that says the same as others does no harm and gets no load. Whether it can hold is
 * not told here, because the pose is measured afterwards.
 *
 * @param matrix Rows of `size` numbers.
 */
export function factorRows(matrix: Float64Array, size: number): IRowFactor {
  const lower: Float64Array = new Float64Array(size * size);
  const repeats: Uint8Array = new Uint8Array(size);
  for (let row: number = 0; row < size; ++row) {
    for (let column: number = 0; column <= row; ++column) {
      let left: number = matrix[size * row + column]!;
      for (let inner: number = 0; inner < column; ++inner)
        left -= lower[size * row +
        inner]! * lower[size * column +
        inner]!;
      if (column < row) {
        if (repeats[column] === 0)
          lower[size * row +
          column] = left / lower[size * column +
          column]!;
      } else if (left > REPEATS * matrix[size * row +
        row]!)
        lower[size * row +
        row] = Math.sqrt(left);
      else {
        repeats[row] = 1;
        lower.fill(0, size * row, size * (row + 1));
      }
    }
  }
  const solve = (right: Float64Array): Float64Array => {
    const answer: Float64Array = new Float64Array(size);
    for (let row: number = 0; row < size; ++row) {
      if (repeats[row] === 1) continue;
      let left: number = right[row]!;
      for (let inner: number = 0; inner < row; ++inner)
        left -= lower[size * row +
        inner]! * answer[inner]!;
      answer[row] = left / lower[size * row + row]!;
    }
    for (let row: number = size - 1; row >= 0; --row) {
      if (repeats[row] === 1) continue;
      let left: number = answer[row]!;
      for (let inner: number = row +
        1; inner < size; ++inner)
        left -= lower[size * inner +
        row]! * answer[inner]!;
      answer[row] = left / lower[size * row + row]!;
    }
    return answer;
  };
  return { repeats, solve };
}

/** Part of its first value below which a pivot belongs to a row that repeats others. */
const REPEATS: number = 1e-10;

/** The factor of a symmetric matrix without negative directions. */
interface IRowFactor {
  /** Which rows repeat others. They get nothing. */
  readonly repeats: Uint8Array;

  /** Solve for one right side. */
  readonly solve: (right: Float64Array) => Float64Array;
}
