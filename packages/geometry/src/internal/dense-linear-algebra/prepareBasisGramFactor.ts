/**
 * Compute the upper-triangular `cols x cols` Gram factor `R` (row-major) such
 * that `R^T R = B^T B` via thin Householder QR in `float64`, preserving exact
 * parameter-to-vertex L2 metric equivalence (`||R (c1 - c2)||_2 = ||B (c1 - c2)||_2`)
 * without squaring the condition number or calling `sqrtm`.
 *
 * @reference [GNM](https://github.com/google/GNM): the metric of a basis, upgraded
 * from float32 square-root Gram matrix to float64 thin Householder QR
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
  work.set(basis.subarray(0, rows * cols));

  const limit: number = Math.min(rows, cols);
  const v: Float64Array = new Float64Array(rows);
  const dots: Float64Array = new Float64Array(cols);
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
    if (k + 1 < cols) {
      dots.fill(0, k + 1, cols);
      for (let r: number = k; r < rows; ++r) {
        const vr: number = v[r]!;
        if (vr === 0) continue;
        const rOff: number = r * cols;
        for (let j: number = k + 1; j < cols; ++j)
          dots[j] = dots[j]! + vr * work[rOff + j]!;
      }
      for (let j: number = k + 1; j < cols; ++j)
        dots[j] = beta * dots[j]!;
      for (let r: number = k; r < rows; ++r) {
        const vr: number = v[r]!;
        if (vr === 0) continue;
        const rOff: number = r * cols;
        for (let j: number = k + 1; j < cols; ++j)
          work[rOff + j] = work[rOff + j]! - dots[j]! * vr;
      }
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
