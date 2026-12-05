/**
 * Render a thrown value, falling back when its inspection or coercion throws.
 */
export function errorText(error: unknown): string {
  try {
    return error instanceof Error
      ? `${error.name}: ${error.message}`
      : String(error);
  } catch {
    return "an uninspectable thrown value";
  }
}
