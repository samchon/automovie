/*
 * Refuse a negative distance/absorption/coefficient scalar while
 * preserving admitted zero.
 */
export function assertNonnegative(value: number, label: string): void {
  if (value < 0) throw new Error(`${label} must be non-negative`);
}
