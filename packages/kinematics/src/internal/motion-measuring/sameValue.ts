/** Whether two plain values are equal in all their members. One that is `undefined` counts as absent. */
export function sameValue(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (
    typeof a !== "object" ||
    typeof b !== "object" ||
    a === null ||
    b === null
  )
    return false;
  // A freshly owned buffer may have the same values in a different
  // allocation. Compare the view itself without enumerating its keys.
  if (ArrayBuffer.isView(a) || ArrayBuffer.isView(b)) {
    const indexed = (v: object): v is ArrayLike<unknown> => ArrayBuffer.isView(v) &&
      "length" in v;
    if (
      !indexed(a) ||
      !indexed(b) ||
      a.constructor !== b.constructor ||
      a.length !== b.length
    )
      return false;
    for (let i = 0; i < a.length; ++i) if (!Object.is(a[i], b[i])) return false;
    return true;
  }
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length)
      return false;
    for (let i = 0; i < a.length; ++i) if (!sameValue(a[i], b[i])) return false;
    return true;
  }
  const read = (value: object, key: string): unknown => (value as Readonly<Record<string, unknown>>)[key];
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].every((key) =>
    sameValue(read(a, key), read(b, key)),
  );
}
