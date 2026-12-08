import { readGjkAdjacentDouble } from "./readGjkAdjacentDouble";
import { readGjkSumError } from "./readGjkSumError";

/** Read just the upper endpoint of a sum. */
export function sumGjkUpper(a: number, b: number): number {
  if (a === 0) return b;
  if (b === 0) return a;
  const value: number = a + b;
  return readGjkSumError(a, b, value) <= 0
    ? value
    : readGjkAdjacentDouble(value, true);
}
