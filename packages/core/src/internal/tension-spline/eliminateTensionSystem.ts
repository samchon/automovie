import type { IEliminateOut } from "./IEliminateOut";
import type { IEliminateScratch } from "./IEliminateScratch";

/**
 * Solve the tridiagonal rows in `scratch` into `out` from `offset`.
 *
 * Sub-diagonal from 0, diagonal from `n`, super-diagonal from `2n`, right
 * side from `rhs`; elimination works in `scratch` from `4n`.
 */
export function eliminateTensionSystem(
  count: number,
  n: number,
  rhs: number,
  scratch: IEliminateScratch,
  out: IEliminateOut,
  offset: number,
): void {
  if (count <= 0) return;
  const cp: number = 4 * n;
  const dp: number = 5 * n;
  scratch[cp] = scratch[2 * n]! / scratch[n]!;
  scratch[dp] = scratch[rhs]! / scratch[n]!;
  for (let r: number = 1; r < count; ++r) {
    const denominator: number =
      scratch[n + r]! - scratch[r]! * scratch[cp + r - 1]!;
    scratch[cp + r] = scratch[2 * n + r]! / denominator;
    scratch[dp + r] =
      (scratch[rhs + r]! - scratch[r]! * scratch[dp + r - 1]!) / denominator;
  }
  out[offset + count - 1] = scratch[dp + count - 1]!;
  for (let r: number = count - 2; r >= 0; --r)
    out[offset + r] =
      scratch[dp + r]! - scratch[cp + r]! * out[offset + r + 1]!;
}
