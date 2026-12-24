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
  const read = (value: object, key: string): unknown => (value as Readonly<Record<string, unknown>>)[key];
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].every((key) =>
    sameValue(read(a, key), read(b, key)),
  );
}
