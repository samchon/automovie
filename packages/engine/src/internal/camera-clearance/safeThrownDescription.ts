/**
 * Describe a thrown value without letting a hostile coercion escape.
 */
export function safeThrownDescription(error: unknown): string {
  try {
    return String(error);
  } catch {
    return "an uninspectable thrown value";
  }
}
