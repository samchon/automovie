import type { AutoMovieBernsteinGrid64 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";

let idle: Float64Array | undefined;

/** Bound the second-derivative Taylor terms of a unit bicubic cell. */
export function boundBicubicSecondDerivatives64(
  grid: AutoMovieBernsteinGrid64,
): [number, number, number] {
  const flat = idle ?? new Float64Array(48);
  idle = undefined;
  try {
    return bound(grid, flat);
  } finally {
    idle = flat;
  }
}

function bound(
  grid: AutoMovieBernsteinGrid64,
  flat: Float64Array,
): [number, number, number] {
  for (let row: number = 0; row < 4; ++row) {
    const r = grid[row]!;
    for (let col: number = 0; col < 4; ++col) {
      const p = r[col]!;
      const o: number = (row * 4 + col) * 3;
      flat[o] = p[0];
      flat[o + 1] = p[1];
      flat[o + 2] = p[2];
    }
  }
  let uu: number = 0;
  let uv: number = 0;
  let vv: number = 0;
  // Bernstein differentiation gives the pure factors 3 × 2 and mixed 3 × 3.
  // Each derivative lies in the convex hull of its difference coefficients.
  for (let row: number = 0; row < 4; ++row) {
    const rowOff: number = row * 12;
    for (let col: number = 0; col < 2; ++col) {
      const o0: number = rowOff + col * 3;
      const o1: number = o0 + 3;
      const o2: number = o0 + 6;
      const val: number =
        6 *
        hypotBinary64(
          flat[o2]! - 2 * flat[o1]! + flat[o0]!,
          flat[o2 + 1]! - 2 * flat[o1 + 1]! + flat[o0 + 1]!,
          flat[o2 + 2]! - 2 * flat[o1 + 2]! + flat[o0 + 2]!,
        );
      if (val > uu) uu = val;
    }
  }
  for (let row: number = 0; row < 2; ++row) {
    const r0: number = row * 12;
    const r1: number = r0 + 12;
    const r2: number = r0 + 24;
    for (let col: number = 0; col < 4; ++col) {
      const c: number = col * 3;
      const val: number =
        6 *
        hypotBinary64(
          flat[r2 + c]! - 2 * flat[r1 + c]! + flat[r0 + c]!,
          flat[r2 + c + 1]! - 2 * flat[r1 + c + 1]! + flat[r0 + c + 1]!,
          flat[r2 + c + 2]! - 2 * flat[r1 + c + 2]! + flat[r0 + c + 2]!,
        );
      if (val > vv) vv = val;
    }
  }
  for (let row: number = 0; row < 3; ++row) {
    const r0: number = row * 12;
    const r1: number = r0 + 12;
    for (let col: number = 0; col < 3; ++col) {
      const c0: number = col * 3;
      const c1: number = c0 + 3;
      const val: number =
        9 *
        hypotBinary64(
          flat[r1 + c1]! - flat[r1 + c0]! - (flat[r0 + c1]! - flat[r0 + c0]!),
          flat[r1 + c1 + 1]! -
            flat[r1 + c0 + 1]! -
            (flat[r0 + c1 + 1]! - flat[r0 + c0 + 1]!),
          flat[r1 + c1 + 2]! -
            flat[r1 + c0 + 2]! -
            (flat[r0 + c1 + 2]! - flat[r0 + c0 + 2]!),
        );
      if (val > uv) uv = val;
    }
  }
  // Detects overflow of this code's own differences, not an invalid input.
  if (uu === Infinity || uv === Infinity || vv === Infinity)
    throw new Error("overflowed tensor derivative estimate");
  // Unit-cell pure and mixed interpolation errors have these Taylor weights.
  return [uu / 8, uv / 4, vv / 8];
}
