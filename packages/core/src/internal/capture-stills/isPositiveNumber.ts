/** Check a stored number above zero; JSON numbers are never NaN or infinite. */
export function isPositiveNumber(value: unknown): value is number {
  return typeof value === "number" && value > 0;
}
