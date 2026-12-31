import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";

// Compare the exact gap with two coordinate errors, including the case
// where a rounded subtraction lands exactly on the boundary.
export function beyondPlanarPad(high: number, low: number, rounding: number): boolean {
  if (high <= low) return false;
  if (rounding === 0) return true;
  const gap: number = high - low;
  const pad: number = 2 * rounding;
  if (gap !== pad) return gap > pad;
  if (gap === Infinity) {
    const grid: bigint[] = finiteBinary64Grid([high, low, rounding]);
    return grid[0]! - grid[1]! > 2n * grid[2]!;
  }
  // FastTwoSum, subtracting the larger magnitude first.
  return Math.abs(high) >= Math.abs(low) ? high - gap > low : -low - gap > -high;
}
