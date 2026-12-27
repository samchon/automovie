import { overflowsBinary64 } from "../binary64/overflowsBinary64";

/** Factor a consecutive diagonal block with the pivot test of the entire system. */
export function factorCholeskyBlock(
  stands: (pivot: number, taken: number) => boolean,
  rows: readonly (readonly number[])[],
  damping: number | readonly number[] = 0,
  scratch?: Float64Array,
): ((right: readonly number[]) => number[]) | null {
  const size: number = rows.length;
  const needed: number = size * size;
  const lower: Float64Array =
    scratch !== undefined && scratch.length >= needed
      ? scratch
      : new Float64Array(needed);

  const dampingVec: readonly number[] | null =
    typeof damping === "number" ? null : damping;
  const scalarDamp: number = typeof damping === "number" ? damping : 0;
  for (let i: number = 0; i < size; ++i) {
    const add: number = dampingVec === null ? scalarDamp : dampingVec[i]!;
    const diag: number = rows[i]![i]! + add;
    // Detect the factorization's own arithmetic overflow.
    if (overflowsBinary64(diag)) return null;
  }

  for (let i: number = 0; i < size; ++i) {
    const rowI: readonly number[] = rows[i]!;
    const offI: number = i * size;
    for (let j: number = 0; j < i; ++j) {
      let sum: number = rowI[j]!;
      const offJ: number = j * size;
      for (let k: number = 0; k < j; ++k)
        sum -= lower[offI + k]! * lower[offJ + k]!;
      const entry: number = sum / lower[offJ + j]!;
      // Detect the factorization's own arithmetic overflow.
      if (overflowsBinary64(entry)) return null;
      lower[offI + j] = entry;
    }
    const add: number = dampingVec === null ? scalarDamp : dampingVec[i]!;
    let diag: number = rowI[i]! + add;
    let taken: number = 0;
    for (let k: number = 0; k < i; ++k) {
      const value: number = lower[offI + k]!;
      diag -= value * value;
      taken += value * value;
    }
    if (diag <= 0 || !stands(diag, taken)) return null;
    lower[offI + i] = Math.sqrt(diag);
  }

  return (right: readonly number[]): number[] => {
    const solution: number[] = new Array<number>(size);
    // Forward solve: L y = right.
    for (let i: number = 0; i < size; ++i) {
      let sum: number = right[i]!;
      const offI: number = i * size;
      for (let j: number = 0; j < i; ++j)
        sum -= lower[offI + j]! * solution[j]!;
      solution[i] = sum / lower[offI + i]!;
    }
    // Backward solve: L^T x = y.
    for (let i: number = size - 1; i >= 0; --i) {
      let sum: number = solution[i]!;
      let idx: number = (i + 1) * size + i;
      for (let j: number = i + 1; j < size; ++j) {
        sum -= lower[idx]! * solution[j]!;
        idx += size;
      }
      solution[i] = sum / lower[i * size + i]!;
    }
    return solution;
  };
}
