/**
 * Subtract `A B^T` from the `rows x columns` target `C`, all three row-major in
 * one array. `A` starts at `left` and `B` at `right`. Both have `depth` columns
 * and a row pitch of `pitch`.
 *
 * With `lower`, only the entries on and below the diagonal of `C` are defined
 * afterwards.
 *
 * Accumulates tiles of two rows by four columns in local variables, as the
 * register tile of `giaf/blasfeo@1fe2654` (BSD-2-Clause,
 * `kernel/generic/kernel_dgemm_4x4_lib4.c:46`) does with four by four. Eight
 * sums and six factors fit the sixteen floating-point registers of x64.
 *
 * @reference [BLASFEO](https://github.com/giaf/blasfeo): the register tile of a matrix
 * product
 */
export function subtractBlockProduct(
  values: Float64Array,
  to: number,
  stride: number,
  left: number,
  right: number,
  pitch: number,
  depth: number,
  rows: number,
  columns: number,
  lower: boolean,
): void {
  if (depth === 0) return;
  let i: number = 0;
  for (; i + 1 < rows; i += 2) {
    const t0: number = to + i * stride;
    const t1: number = t0 + stride;
    const a0: number = left + i * pitch;
    const a1: number = a0 + pitch;
    const width: number = lower && i + 2 < columns ? i + 2 : columns;
    let j: number = 0;
    for (; j < width && j + 3 < columns; j += 4) {
      const b0: number = right + j * pitch;
      const b1: number = b0 + pitch;
      const b2: number = b1 + pitch;
      const b3: number = b2 + pitch;
      let s00: number = 0;
      let s01: number = 0;
      let s02: number = 0;
      let s03: number = 0;
      let s10: number = 0;
      let s11: number = 0;
      let s12: number = 0;
      let s13: number = 0;
      for (let k: number = 0; k < depth; ++k) {
        const x0: number = values[a0 + k]!;
        const x1: number = values[a1 + k]!;
        const y0: number = values[b0 + k]!;
        const y1: number = values[b1 + k]!;
        const y2: number = values[b2 + k]!;
        const y3: number = values[b3 + k]!;
        s00 += x0 * y0;
        s01 += x0 * y1;
        s02 += x0 * y2;
        s03 += x0 * y3;
        s10 += x1 * y0;
        s11 += x1 * y1;
        s12 += x1 * y2;
        s13 += x1 * y3;
      }
      values[t0 + j]! -= s00;
      values[t0 + j + 1]! -= s01;
      values[t0 + j + 2]! -= s02;
      values[t0 + j + 3]! -= s03;
      values[t1 + j]! -= s10;
      values[t1 + j + 1]! -= s11;
      values[t1 + j + 2]! -= s12;
      values[t1 + j + 3]! -= s13;
    }
    for (; j < width; ++j) {
      const b: number = right + j * pitch;
      let s0: number = 0;
      let s1: number = 0;
      for (let k: number = 0; k < depth; ++k) {
        const y: number = values[b + k]!;
        s0 += values[a0 + k]! * y;
        s1 += values[a1 + k]! * y;
      }
      values[t0 + j]! -= s0;
      values[t1 + j]! -= s1;
    }
  }
  if (i < rows) {
    const t: number = to + i * stride;
    const a: number = left + i * pitch;
    const width: number = lower && i + 1 < columns ? i + 1 : columns;
    for (let j: number = 0; j < width; ++j) {
      const b: number = right + j * pitch;
      let s: number = 0;
      for (let k: number = 0; k < depth; ++k)
        s += values[a + k]! * values[b + k]!;
      values[t + j]! -= s;
    }
  }
}
