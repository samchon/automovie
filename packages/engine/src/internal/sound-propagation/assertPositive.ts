/**
 * Refuse a nonpositive speed or frame rate before the delay arithmetic.
 *
 * @param value The scalar.
 * @param label The scalar's name in the refusal.
 * @throws When the value is zero or negative.
 */
export function assertPositive(value: number, label: string): void {
  if (value <= 0) throw new Error(`${label} must be positive`);
}
