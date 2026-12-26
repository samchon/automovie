/** Whether two pieces of plain data say the same, whatever objects they are. */
export function sameContent(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (
    typeof a !== "object" ||
    typeof b !== "object" ||
    a === null ||
    b === null
  )
    return false;
  if (isList(a) && isList(b)) {
    if (a.length !== b.length) return false;
    for (let index: number = 0; index < a.length; ++index)
      if (!sameContent(a[index], b[index])) return false;
    return true;
  }
  const names: readonly string[] = Object.keys(a);
  return names.length === Object.keys(b).length &&
    names.every((name: string): boolean => Object.hasOwn(b, name) &&
      sameContent((a as Record<string, unknown>)[name], (b as Record<string, unknown>)[name]));
}

/** Whether numbers name its members, so that they are read without their names. */
function isList(value: object): value is ArrayLike<unknown> {
  return Array.isArray(value) || ArrayBuffer.isView(value);
}
