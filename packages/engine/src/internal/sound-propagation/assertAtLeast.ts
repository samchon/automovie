/*
 * Require a safe whole frame value at or above the caller's bound, without
 * rounding fractional or unsafe input.
 */
export function assertAtLeast(value: number, label: string, minimum: number): void {
  if (value < minimum)
    throw new Error(`${label} must be an integer at least ${minimum}`);
}
