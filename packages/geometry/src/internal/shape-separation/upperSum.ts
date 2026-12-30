import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";

/** FastTwoSum leaves an exact remainder, so equality never widens a tie. */
export function upperSum(a: number, b: number): number {
  const sum: number = a + b;
  if (sum === Infinity || a === -Infinity || b === -Infinity) return sum;
  if (sum === -Infinity) return -Number.MAX_VALUE;
  const low: number = Math.abs(a) >= Math.abs(b) ? (a - sum) + b : (b - sum) + a;
  if (low <= 0) return sum;
  return sum === Number.MAX_VALUE ? Infinity : adjacentFloat64(sum, true);
}
