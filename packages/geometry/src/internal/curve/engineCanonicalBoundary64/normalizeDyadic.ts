import type { CanonicalDyadic } from "./CanonicalDyadic";

export function normalizeDyadic(n: bigint, e: number): CanonicalDyadic {
  if (n === 0n) return { n: 0n, e: 0 };
  while ((n & 1n) === 0n) {
    n >>= 1n;
    e++;
  }
  return { n, e };
}
