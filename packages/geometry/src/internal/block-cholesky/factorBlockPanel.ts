import { subtractBlockProduct } from "./subtractBlockProduct";

/**
 * Factor one block column of a Cholesky factor in place.
 *
 * The row-major panel at `at` has `size` columns. Its first `size` rows hold the
 * lower triangle of the diagonal block `D` and become `L` with `L L^T = D`. The
 * other rows hold the blocks `B` below and become `B L^-T`. `inverse[from + j]`
 * receives the reciprocal of the diagonal entry `j` of `L`.
 *
 * Returns false when pivot `j` does not exceed `floor[from + j]`.
 *
 * Works in strips of four columns, as `giaf/blasfeo@1fe2654` (BSD-2-Clause,
 * `kernel/generic/kernel_dgemm_4x4_lib4.c:5834-5937` and `:6126-6223`) does:
 * subtract the finished columns, then factor the strip.
 *
 * @reference [BLASFEO](https://github.com/giaf/blasfeo): the factorization of a panel
 * in strips of four columns
 */
export function factorBlockPanel(
  values: Float64Array,
  at: number,
  rows: number,
  size: number,
  floor: Float64Array,
  inverse: Float64Array,
  from: number,
): boolean {
  for (let first: number = 0; first < size; first += 4) {
    const width: number = size - first < 4 ? size - first : 4;
    const top: number = at + first * size;
    subtractBlockProduct(
      values,
      top + first,
      size,
      top,
      top,
      size,
      first,
      rows - first,
      width,
      true,
    );
    for (let j: number = 0; j < width; ++j) {
      const row: number = top + j * size + first;
      for (let c: number = 0; c < j; ++c) {
        const other: number = top + c * size + first;
        let entry: number = values[row + c]!;
        for (let k: number = 0; k < c; ++k)
          entry -= values[row + k]! * values[other + k]!;
        values[row + c] = entry * inverse[from + first + c]!;
      }
      let pivot: number = values[row + j]!;
      for (let k: number = 0; k < j; ++k)
        pivot -= values[row + k]! * values[row + k]!;
      if (pivot > floor[from + first + j]!) {
        const root: number = Math.sqrt(pivot);
        values[row + j] = root;
        inverse[from + first + j] = 1 / root;
      } else return false;
    }
    const end: number = at + rows * size + first;
    if (width === 4) {
      const d1: number = top + size + first;
      const d2: number = d1 + size;
      const d3: number = d2 + size;
      const l10: number = values[d1]!;
      const l20: number = values[d2]!;
      const l21: number = values[d2 + 1]!;
      const l30: number = values[d3]!;
      const l31: number = values[d3 + 1]!;
      const l32: number = values[d3 + 2]!;
      const i0: number = inverse[from + first]!;
      const i1: number = inverse[from + first + 1]!;
      const i2: number = inverse[from + first + 2]!;
      const i3: number = inverse[from + first + 3]!;
      for (let row: number = d3 + size; row < end; row += size) {
        const x0: number = values[row]! * i0;
        const x1: number = (values[row + 1]! - x0 * l10) * i1;
        const x2: number = (values[row + 2]! - x0 * l20 - x1 * l21) * i2;
        values[row] = x0;
        values[row + 1] = x1;
        values[row + 2] = x2;
        values[row + 3] =
          (values[row + 3]! - x0 * l30 - x1 * l31 - x2 * l32) * i3;
      }
    } else
      for (let row: number = top + width * size + first; row < end; row += size)
        for (let c: number = 0; c < width; ++c) {
          const other: number = top + c * size + first;
          let entry: number = values[row + c]!;
          for (let k: number = 0; k < c; ++k)
            entry -= values[row + k]! * values[other + k]!;
          values[row + c] = entry * inverse[from + first + c]!;
        }
  }
  return true;
}
