import { adjacentFloat64 } from "../binary64Operations/adjacentFloat64";

/** Downward-rounded product of two nonnegative binary64 numbers. */
export function lowerProduct(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  if (a === Infinity || b === Infinity) return Infinity;
  const raw: number = a * b;
  if (raw === 0) return 0;
  return raw === Infinity ? Number.MAX_VALUE : adjacentFloat64(raw, false);
}
