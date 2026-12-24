/** Whether two declarations say the same. A field that is undefined counts as left out. */
export function sameStructure(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (
    a === null ||
    b === null ||
    typeof a !== "object" ||
    typeof b !== "object"
  )
    return false;
  if (Array.isArray(a) || Array.isArray(b))
    return Array.isArray(a) &&
      Array.isArray(b) &&
      a.length === b.length &&
      a.every((
      item,
      i,
    ) => sameStructure(item, b[i]));
  const first = new Map(
    Object.entries(a).filter(([, value]) => value !== undefined),
  );
  const second = new Map(
    Object.entries(b).filter(([, value]) => value !== undefined),
  );
  return first.size === second.size &&
    [...first].every(([key, value]) => second.has(key) && sameStructure(value, second.get(key)));
}
