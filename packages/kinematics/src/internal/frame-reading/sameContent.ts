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
  const [left, right]: readonly (readonly [string, unknown][])[] = [
    Object.entries(a),
    Object.entries(b),
  ];
  const other: ReadonlyMap<string, unknown> = new Map(right);
  return left!.length === right!.length &&
    left!.every((
    [key, value],
  ): boolean => other.has(key) && sameContent(value, other.get(key)));
}
