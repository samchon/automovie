/**
 * Admit one explicitly stated or unavailable optional identifier.
 */
export function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === "string";
}
