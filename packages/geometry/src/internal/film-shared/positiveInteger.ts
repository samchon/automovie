/*
 * Check a number before using it as a positive integer clock term.
 */
export function positiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}
