/** Whether two plain records hold the same values. An absent member equals an undefined one. */
export function sameRecord(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (
    typeof a !== "object" ||
    typeof b !== "object" ||
    a === null ||
    b === null
  )
    return false;
  const left: Record<string, unknown> = { ...a };
  const right: Record<string, unknown> = { ...b };
  return [...Object.keys(left), ...Object.keys(right)].every(
    (key: string): boolean => sameRecord(left[key], right[key]),
  );
}
