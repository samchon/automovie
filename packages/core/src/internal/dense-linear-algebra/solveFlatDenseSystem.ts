/**
 * Solve one square system stored in a flat row-major augmented `Float64Array`
 * of dimensions `size x (size + 1)` in place by partial-pivot Gaussian
 * elimination.
 *
 * Matches `solveDenseSystem` bit for bit (`Object.is`) with identical pivot
 * selection, `1e-14 * largest` singularity gate, row elimination order, and
 * back-substitution while avoiding `number[][]` indirection and row copies.
 */
export function solveFlatDenseSystem(
  matrix: Float64Array,
  size: number,
  largest: number,
): Float64Array | null {
  const stride: number = size + 1;
  const rowOffsets: Int32Array = new Int32Array(size);
  for (let i: number = 0; i < size; ++i) rowOffsets[i] = i * stride;
  const gate: number = 1e-14 * largest;

  for (let column: number = 0; column < size; ++column) {
    let pivot: number = column;
    let pivotAbs: number = Math.abs(matrix[rowOffsets[column]! + column]!);
    for (let row: number = column + 1; row < size; ++row) {
      const candidateAbs: number = Math.abs(matrix[rowOffsets[row]! + column]!);
      if (candidateAbs > pivotAbs) {
        pivot = row;
        pivotAbs = candidateAbs;
      }
    }
    if (pivotAbs <= gate) return null;
    if (pivot !== column) {
      const tmp: number = rowOffsets[column]!;
      rowOffsets[column] = rowOffsets[pivot]!;
      rowOffsets[pivot] = tmp;
    }
    const pivotBase: number = rowOffsets[column]!;
    const pivotValue: number = matrix[pivotBase + column]!;
    const firstEntry: number = column + 1;
    let row: number = column + 1;
    for (; row + 3 < size; row += 4) {
      const r0: number = rowOffsets[row]!;
      const r1: number = rowOffsets[row + 1]!;
      const r2: number = rowOffsets[row + 2]!;
      const r3: number = rowOffsets[row + 3]!;
      const f0: number = matrix[r0 + column]! / pivotValue;
      const f1: number = matrix[r1 + column]! / pivotValue;
      const f2: number = matrix[r2 + column]! / pivotValue;
      const f3: number = matrix[r3 + column]! / pivotValue;
      for (let entry: number = firstEntry; entry < stride; ++entry) {
        const pv: number = matrix[pivotBase + entry]!;
        matrix[r0 + entry] = matrix[r0 + entry]! - f0 * pv;
        matrix[r1 + entry] = matrix[r1 + entry]! - f1 * pv;
        matrix[r2 + entry] = matrix[r2 + entry]! - f2 * pv;
        matrix[r3 + entry] = matrix[r3 + entry]! - f3 * pv;
      }
    }
    for (; row < size; ++row) {
      const rowBase: number = rowOffsets[row]!;
      const factor: number = matrix[rowBase + column]! / pivotValue;
      for (let entry: number = firstEntry; entry < stride; ++entry)
        matrix[rowBase + entry] =
          matrix[rowBase + entry]! - factor * matrix[pivotBase + entry]!;
    }
  }

  const solution: Float64Array = new Float64Array(size);
  for (let row: number = size - 1; row >= 0; --row) {
    const rowBase: number = rowOffsets[row]!;
    let sum: number = matrix[rowBase + size]!;
    for (let entry: number = row + 1; entry < size; ++entry)
      sum -= matrix[rowBase + entry]! * solution[entry]!;
    solution[row] = sum / matrix[rowBase + row]!;
  }
  return solution;
}
