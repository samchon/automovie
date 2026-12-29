/** Compare lists and plain records by content and other objects by identity. */
export function sameContent(left: unknown, right: unknown): boolean {
  const pairs = new Map<object, object>();
  function equal(a: unknown, b: unknown): boolean {
    if (Object.is(a, b)) return true;
    if (!plain(a) || !plain(b) || Array.isArray(a) !== Array.isArray(b)) return false;
    if (Array.isArray(a) && a.length !== b.length) return false;
    if (pairs.has(a)) return pairs.get(a) === b;
    pairs.set(a, b);
    const keys = Object.keys(a);
    const matches = keys.length === Object.keys(b).length &&
      keys.every((key) => Object.hasOwn(b, key) && equal(a[key], b[key]));
    pairs.delete(a);
    return matches;
  }
  try {
    return equal(left, right);
  } catch {
    // Distinct findings with unreadable fields cannot be shown equal.
    return false;
  }
}

/** The records and lists whose own fields describe their contents. */
export function plain(value: unknown): value is Readonly<Record<string, unknown>> {
  if (typeof value !== "object" || value === null) return false;
  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null || prototype === Array.prototype;
}
