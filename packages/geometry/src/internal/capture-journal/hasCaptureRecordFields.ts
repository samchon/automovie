/** Recognize an object envelope without admitting arrays or primitives. */
export function hasCaptureRecordFields(
  value: unknown,
): value is Readonly<Record<string, unknown>> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
