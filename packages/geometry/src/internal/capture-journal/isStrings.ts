/**
 * Check a string list without depending on an inferred JSON array type.
 */
export function isStrings(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((item: unknown): boolean => typeof item === "string")
  );
}
