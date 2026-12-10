/**
 * Refuse a negative distance, absorption or coefficient, admitting zero.
 *
 * @param value The scalar.
 * @param label The scalar's name in the refusal.
 * @throws When the value is negative.
 */
export function assertNonnegative(value: number, label: string): void {
  if (value < 0) throw new Error(`${label} must be non-negative`);
}
