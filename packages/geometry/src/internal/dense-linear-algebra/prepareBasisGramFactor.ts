/**
 * Compute the upper-triangular `cols x cols` Gram factor `R` (row-major) such
 * that `R^T R = B^T B` via thin Householder QR in `float64`, preserving exact
 * parameter-to-vertex L2 metric equivalence (`||R (c1 - c2)||_2 = ||B (c1 - c2)||_2`)
 * without squaring the condition number or calling `sqrtm`.
 *
 * @reference [GNM](https://github.com/google/GNM): the metric of a basis,
 * `gnm/shape/gnm_utils.py:329-378` at 786bc242b0c3 (Apache-2.0), here upgraded from
 * float32 `sqrtm(B^T B)` to float64 thin Householder QR
 */
export function prepareBasisGramFactor(
  basis: Float64Array,
  rows: number,
  cols: number,
): Float64Array {
  if (rows < 0 || cols < 0 || basis.length < rows * cols)
    throw new RangeError("Basis dimensions do not match buffer length.");
  const R: Float64Array = new Float64Array(cols * cols);
  if (cols === 0 || rows === 0) return R;

  // Work on a mutable copy of the leading rows*cols block.
  const work: Float64Array = new Float64Array(rows * cols);
  for (let i: number = 0; i < rows * cols; ++i) work[i] = basis[i]!;

  const limit: number = Math.min(rows, cols);
  const v: Float64Array = new Float64Array(rows);
  for (let k: number = 0; k < limit; ++k) {
    let normSq: number = 0;
    for (let r: number = k; r < rows; ++r) {
      const val: number = work[r * cols + k]!;
      normSq += val * val;
    }
    if (normSq === 0) continue;
    const norm: number = Math.sqrt(normSq);
    const x0: number = work[k * cols + k]!;
    const alpha: number = x0 >= 0 ? -norm : norm;
    const v0: number = x0 - alpha;
    v[k] = v0;
    let vNormSq: number = v0 * v0;
    for (let r: number = k + 1; r < rows; ++r) {
      const vr: number = work[r * cols + k]!;
      v[r] = vr;
      vNormSq += vr * vr;
    }
    if (vNormSq === 0) continue;
    const beta: number = 2 / vNormSq;
    work[k * cols + k] = alpha;
    for (let r: number = k + 1; r < rows; ++r) work[r * cols + k] = 0;
    for (let j: number = k + 1; j < cols; ++j) {
      let dot: number = 0;
      for (let r: number = k; r < rows; ++r) dot += v[r]! * work[r * cols + j]!;
      const factor: number = beta * dot;
      for (let r: number = k; r < rows; ++r)
        work[r * cols + j] = work[r * cols + j]! - factor * v[r]!;
    }
  }

  for (let i: number = 0; i < limit; ++i) {
    const sign: number = work[i * cols + i]! < 0 ? -1 : 1;
    for (let j: number = i; j < cols; ++j) {
      R[i * cols + j] = sign * work[i * cols + j]!;
    }
  }
  return R;
}
