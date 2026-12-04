/*
 * Numeric rows and nested family tuples compare dense own entries in left/right
 * order. Matching array identity never skips admission. Optional undefined
 * record fields retain their existing absent-field meaning; unavailable
 * curvature remains null. First mismatch stops before later getters, while
 * reached getter failures propagate.
 */
export function same(a: unknown, b: unknown, numeric: boolean = false): boolean {
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length)
      return false;
    for (let q: number = 0; q < a.length; q++) {
      const left: unknown = a[q];
      const right: unknown = b[q];
      if (typeof left === "number") {
        if (left !== right) return false;
      } else if (
        numeric ||
        !Array.isArray(left) ||
        !Array.isArray(right) ||
        !same(left, right)
      )
        return false;
    }
    return true;
  }
  if (a === b && (a === null || typeof a !== "object")) return true;
  if (
    a === null ||
    b === null ||
    typeof a !== "object" ||
    typeof b !== "object"
  )
    return false;
  const left: Record<string, unknown> = a as Record<string, unknown>;
  const right: Record<string, unknown> = b as Record<string, unknown>;
  const keys: string[] = Object.keys(left).filter(
    (key: string): boolean => left[key] !== undefined,
  );
  return (
    keys.length ===
      Object.keys(right).filter(
        (key: string): boolean => right[key] !== undefined,
      ).length &&
    keys.every((key: string): boolean => same(left[key], right[key]))
  );
}
