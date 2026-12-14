/**
 * Compare two strings lexicographically by UTF-16 code units, returning -1,
 * 0 or 1 for less, equal or greater.
 */
export function compareCodeUnits(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
