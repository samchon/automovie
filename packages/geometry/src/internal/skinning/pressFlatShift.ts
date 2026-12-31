/**
 * Write the shortest vector that a matrix without an inverse takes nearest to a given one.
 *
 * The matrix is taken apart into directions that it reaches, by orthogonalisation with the
 * greatest column first (Businger and Golub 1965), and its rows along them once more. Neither
 * squares the matrix, so the answer keeps all digits that the matrix gives.
 *
 * @param m Row-major, nine numbers from `base` on.
 * @returns Whether the matrix takes it there, to a billionth of its length.
 */
export function pressFlatShift(
  m: Float64Array,
  base: number,
  x: number,
  y: number,
  z: number,
  out: Float64Array,
  at: number,
  work: Float64Array = new Float64Array(33),
): boolean {
  // Three columns, three image directions, three rows, three coefficients
  // and the remaining right-hand side. The second pass reuses the rows.
  let square: number = 0;
  for (let i: number = 0; i < 3; ++i) {
    const column: number = 3 * i;
    for (let j: number = 0; j < 3; ++j)
      work[column + j] = m[base + 3 * j + i]!;
    square += dot(work, column, column);
  }
  const size: number = Math.sqrt(square);
  out.fill(0, at, at + 3);
  const wanted: number = Math.sqrt(x * x + y * y + z * z);
  if (size === 0) return wanted === 0;
  work[30] = x;
  work[31] = y;
  work[32] = z;
  let rank: number = 0;
  for (; rank < 3; ++rank) {
    let pivot: number = 0;
    let greatest: number = dot(work, 0, 0);
    for (let i: number = 3; i < 9; i += 3) {
      const value: number = dot(work, i, i);
      if (value <= greatest) continue;
      greatest = value;
      pivot = i;
    }
    if (Math.sqrt(greatest) <= FLAT * size) break;
    const unit: number = 9 + 3 * rank;
    work.copyWithin(unit, pivot, pivot + 3);
    for (let i: number = 9; i < unit; i += 3)
      take(work, unit, i, dot(work, unit, i));
    scale(work, unit, 1 / Math.sqrt(dot(work, unit, unit)));
    for (let i: number = 0; i < 3; ++i) {
      const along: number = dot(work, 3 * i, unit);
      take(work, 3 * i, unit, along);
      work[18 + 3 * rank + i] = along;
    }
    const share: number = dot(work, 30, unit);
    work[27 + rank] = share;
    take(work, 30, unit, share);
  }

  // The shortest vector lies in the span of the rows.
  for (let i: number = 0; i < rank; ++i) {
    const row: number = 18 + 3 * i;
    let share: number = work[27 + i]!;
    for (let k: number = 0; k < i; ++k) {
      const other: number = 18 + 3 * k;
      const along: number = dot(work, row, other);
      take(work, row, other, along);
      share -= along * work[27 + k]!;
    }
    const length: number = Math.sqrt(dot(work, row, row));
    scale(work, row, 1 / length);
    const part: number = share / length;
    work[27 + i] = part;
    for (let d: number = 0; d < 3; ++d) out[at + d]! += part * work[row + d]!;
  }
  const p: number = residual(m, base, out, at, x);
  const q: number = residual(m, base + 3, out, at, y);
  const r: number = residual(m, base + 6, out, at, z);
  // Golub and Van Loan (2013, 5.2.8), relative Euclidean residual.
  return Math.sqrt(p * p + q * q + r * r) <= 1e-9 * wanted;
}

function residual(
  matrix: Float64Array,
  row: number,
  out: Float64Array,
  at: number,
  value: number,
): number {
  return matrix[row]! * out[at]! + matrix[row + 1]! * out[at + 1]! +
    matrix[row + 2]! * out[at + 2]! - value;
}

/**
 * Relative column-independence cutoff (`1e-6`, dimensionless share of matrix
 * scale; Golub & Van Loan 2013 §5.2.8) below which a residual column vanishes.
 */
const FLAT: number = 1e-6;

function dot(work: Float64Array, a: number, b: number): number {
  return work[a]! * work[b]! + work[a + 1]! * work[b + 1]! + work[a + 2]! * work[b + 2]!;
}

function scale(work: Float64Array, at: number, factor: number): void {
  for (let d: number = 0; d < 3; ++d) work[at + d]! *= factor;
}

function take(work: Float64Array, from: number, direction: number, share: number): void {
  for (let d: number = 0; d < 3; ++d) work[from + d]! -= share * work[direction + d]!;
}
