/** Detect signed overflow in a rounded binary64 result. */
export function overflowsBinary64(value: number): boolean {
  return value === Infinity || value === -Infinity;
}
