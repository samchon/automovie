/*
 * Ascending order with nulls last.
 */
export function ascending(a: number | null, b: number | null): number {
  return a === null ? (b === null ? 0 : 1) : b === null ? -1 : a - b;
}
