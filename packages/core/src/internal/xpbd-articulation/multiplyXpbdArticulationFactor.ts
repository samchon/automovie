import { XPBD_ARTICULATION_FACTOR_SIX } from "./XPBD_ARTICULATION_FACTOR_SIX";

/**
 * A row-major 6x6 matrix times a 6-vector.
 */
export function multiplyXpbdArticulationFactor(
  matrix: readonly number[],
  v: readonly number[],
): number[] {
  return XPBD_ARTICULATION_FACTOR_SIX.map((r: number): number => {
    let sum: number = 0;
    for (let k: number = 0; k < 6; ++k) sum += matrix[r * 6 + k]! * v[k]!;
    return sum;
  });
}
