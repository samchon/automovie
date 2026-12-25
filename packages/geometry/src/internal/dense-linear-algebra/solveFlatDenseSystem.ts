import { preparePivotGate } from "./preparePivotGate";

/**
 * Solve one square system stored in a flat row-major augmented `Float64Array`
 * of dimensions `size x (size + 1)` in place by partial-pivot Gaussian
 * elimination.
 *
 * Matches `solveDenseSystem` bit for bit (`Object.is`) with identical pivot
 * selection, singularity gate, row elimination order, and
 * back-substitution while avoiding `number[][]` indirection and row copies.
 *
 * @reference [BLASFEO](https://github.com/giaf/blasfeo): the panel of four columns and
 * its trailing update
 */
export function solveFlatDenseSystem(
  matrix: Float64Array,
  size: number,
): Float64Array | null {
  const stride: number = size + 1;
  const rowOffsets: Int32Array = new Int32Array(size);
  for (let i: number = 0; i < size; ++i) rowOffsets[i] = i * stride;

  const stands: (pivot: number, taken: number) => boolean =
    preparePivotGate(size);
  // Factor a four-column panel, then update its trailing block once.
  // See BLASFEO 1fe2654d7a1c, blasfeo_hp_cm/dgetrf.c, blasfeo_hp_dgetrf_rp.
  // Keep scalar divisions and ordered subtractions for archive reproducibility.
  for (let base: number = 0; base < size; base += 4) {
    const end: number = Math.min(base + 4, size);
    for (let column: number = base; column < end; ++column) {
      let pivot: number = column;
      let pivotAbs: number = Math.abs(matrix[rowOffsets[column]! + column]!);
      for (let row: number = column + 1; row < size; ++row) {
        const candidateAbs: number = Math.abs(
          matrix[rowOffsets[row]! + column]!,
        );
        if (candidateAbs > pivotAbs) {
          pivot = row;
          pivotAbs = candidateAbs;
        }
      }
      const lead: number = rowOffsets[pivot]!;
      let taken: number = 0;
      for (let prior: number = 0; prior < column; ++prior)
        taken += Math.abs(
          matrix[lead + prior]! * matrix[rowOffsets[prior]! + column]!,
        );
      if (!stands(pivotAbs, taken)) return null;
      if (pivot !== column) {
        const tmp: number = rowOffsets[column]!;
        rowOffsets[column] = rowOffsets[pivot]!;
        rowOffsets[pivot] = tmp;
      }
      const pivotBase: number = rowOffsets[column]!;
      const pivotValue: number = matrix[pivotBase + column]!;

      // Only the chosen pivot needs its trailing entries before the block
      // update. Earlier factors move with the row through the offset table.
      for (let j: number = base; j < column; ++j) {
        const factor: number = matrix[pivotBase + j]!;
        const prior: number = rowOffsets[j]!;
        for (let k: number = end; k < stride; ++k)
          matrix[pivotBase +
            k] =
            matrix[pivotBase +
            k]! - factor * matrix[prior +
            k]!;
      }
      for (let row: number = column + 1; row < size; ++row) {
        const r: number = rowOffsets[row]!;
        const factor: number = matrix[r + column]! / pivotValue;
        matrix[r + column] = factor;
        for (let k: number = column + 1; k < end; ++k)
          matrix[r + k] = matrix[r + k]! - factor * matrix[pivotBase + k]!;
      }
    }
    if (end === size) break;

    // Four rows share the same four pivot entries, including the right side.
    const p0: number = rowOffsets[base]!;
    const p1: number = rowOffsets[base + 1]!;
    const p2: number = rowOffsets[base + 2]!;
    const p3: number = rowOffsets[base + 3]!;
    let row: number = end;
    for (; row + 3 < size; row += 4) {
      const r0: number = rowOffsets[row]!;
      const f00: number = matrix[r0 + base]!;
      const f01: number = matrix[r0 + base + 1]!;
      const f02: number = matrix[r0 + base + 2]!;
      const f03: number = matrix[r0 + base + 3]!;
      const r1: number = rowOffsets[row + 1]!;
      const f10: number = matrix[r1 + base]!;
      const f11: number = matrix[r1 + base + 1]!;
      const f12: number = matrix[r1 + base + 2]!;
      const f13: number = matrix[r1 + base + 3]!;
      const r2: number = rowOffsets[row + 2]!;
      const f20: number = matrix[r2 + base]!;
      const f21: number = matrix[r2 + base + 1]!;
      const f22: number = matrix[r2 + base + 2]!;
      const f23: number = matrix[r2 + base + 3]!;
      const r3: number = rowOffsets[row + 3]!;
      const f30: number = matrix[r3 + base]!;
      const f31: number = matrix[r3 + base + 1]!;
      const f32: number = matrix[r3 + base + 2]!;
      const f33: number = matrix[r3 + base + 3]!;
      for (let k: number = end; k < stride; ++k) {
        const a: number = matrix[p0 + k]!;
        const b: number = matrix[p1 + k]!;
        const c: number = matrix[p2 + k]!;
        const d: number = matrix[p3 + k]!;
        matrix[r0 +
          k] =
          matrix[r0 +
          k]! - f00 * a - f01 * b - f02 * c - f03 * d;
        matrix[r1 +
          k] =
          matrix[r1 +
          k]! - f10 * a - f11 * b - f12 * c - f13 * d;
        matrix[r2 +
          k] =
          matrix[r2 +
          k]! - f20 * a - f21 * b - f22 * c - f23 * d;
        matrix[r3 +
          k] =
          matrix[r3 +
          k]! - f30 * a - f31 * b - f32 * c - f33 * d;
      }
    }
    for (; row < size; ++row) {
      const r: number = rowOffsets[row]!;
      const a: number = matrix[r + base]!;
      const b: number = matrix[r + base + 1]!;
      const c: number = matrix[r + base + 2]!;
      const d: number = matrix[r + base + 3]!;
      for (let k: number = end; k < stride; ++k)
        matrix[r +
          k] = matrix[r +
          k]! - a * matrix[p0 +
          k]! - b * matrix[p1 +
          k]!
          - c * matrix[p2 + k]! - d * matrix[p3 + k]!;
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
