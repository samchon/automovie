import { factorRows } from "./factorRows";

/**
 * Prepare the matrix `N W^-1 N^T` of some rows `N` over the free unknowns with weights `W`.
 *
 * Extracts per-row sparse non-zero column lists over free unknowns so Gram assembly and
 * load pull-back skip all zero and clamped columns.
 */
export function prepareBalance(
  rows: readonly Float64Array[],
  weights: Float64Array,
  free: Uint8Array,
): IBalance {
  const count: number = rows.length;
  const width: number = weights.length;
  const invWeights: Float64Array = new Float64Array(width);
  for (let u: number = 0; u < width; ++u)
    invWeights[u] = free[u] === 1 ? 1 / weights[u]! : 0;

  // Compact sparse representation of each row over free non-zero unknowns.
  const sparseIndices: Int32Array[] = new Array(count);
  const sparseValues: Float64Array[] = new Array(count);
  const sparseScaled: Float64Array[] = new Array(count);
  for (let row: number = 0; row < count; ++row) {
    const dense: Float64Array = rows[row]!;
    let nnz: number = 0;
    for (let u: number = 0; u < width; ++u)
      if (free[u] === 1 && dense[u]! !== 0) ++nnz;
    const indices: Int32Array = new Int32Array(nnz);
    const values: Float64Array = new Float64Array(nnz);
    const scaled: Float64Array = new Float64Array(nnz);
    let at: number = 0;
    for (let u: number = 0; u < width; ++u) {
      const val: number = dense[u]!;
      if (free[u] === 1 && val !== 0) {
        indices[at] = u;
        values[at] = val;
        scaled[at] = val * invWeights[u]!;
        ++at;
      }
    }
    sparseIndices[row] = indices;
    sparseValues[row] = values;
    sparseScaled[row] = scaled;
  }

  // Scatter-gather Gram matrix assembly over non-zero columns only.
  const matrix: Float64Array = new Float64Array(count * count);
  const work: Float64Array = new Float64Array(width);
  for (let row: number = 0; row < count; ++row) {
    const rIdx: Int32Array = sparseIndices[row]!;
    const rScaled: Float64Array = sparseScaled[row]!;
    const rLen: number = rIdx.length;
    if (rLen === 0) continue;
    for (let k: number = 0; k < rLen; ++k) work[rIdx[k]!] = rScaled[k]!;
    for (let column: number = 0; column <= row; ++column) {
      const cIdx: Int32Array = sparseIndices[column]!;
      const cVal: Float64Array = sparseValues[column]!;
      let sum: number = 0;
      for (let k: number = 0; k < cIdx.length; ++k)
        sum += cVal[k]! * work[cIdx[k]!]!;
      matrix[count * row + column] = sum;
      matrix[count * column + row] = sum;
    }
    for (let k: number = 0; k < rLen; ++k) work[rIdx[k]!] = 0;
  }
  const { repeats, solve } = factorRows(matrix, count);
  const pull = (loads: Float64Array): Float64Array => {
    const moved: Float64Array = new Float64Array(width);
    for (let index: number = 0; index < count; ++index) {
      const load: number = loads[index]!;
      if (load === 0) continue;
      const idx: Int32Array = sparseIndices[index]!;
      const sc: Float64Array = sparseScaled[index]!;
      for (let k: number = 0; k < idx.length; ++k) {
        const u: number = idx[k]!;
        moved[u] = moved[u]! + load * sc[k]!;
      }
    }
    return moved;
  };
  return { repeats, load: solve, pull };
}

/** How some rows pull at the unknowns that are free. */
interface IBalance {
  /** Which rows repeat others. */
  readonly repeats: Uint8Array;

  /** Loads of the rows that change their values by `right` with the least weighted squares. */
  readonly load: (right: Float64Array) => Float64Array;

  /** The unknowns that some loads give, 0 for one that is not free. */
  readonly pull: (loads: Float64Array) => Float64Array;
}
