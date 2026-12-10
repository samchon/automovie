/**
 * Refuse a frame value below the caller's bound.
 *
 * The contract already requires a safe integer, so only the bound is checked.
 *
 * @param value The frame value.
 * @param label The value's name in the refusal.
 * @param minimum The least admitted value.
 * @throws When the value is below the bound.
 */
export function assertAtLeast(value: number, label: string, minimum: number): void {
  if (value < minimum)
    throw new Error(`${label} must be an integer at least ${minimum}`);
}
