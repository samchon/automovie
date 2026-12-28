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
  // A member of both is compared once, so the work grows with the members and not with the depth.
  return (
    Object.keys(left).every((key: string): boolean =>
      sameRecord(left[key], right[key]),
    ) &&
    Object.keys(right).every(
      (key: string): boolean =>
        right[key] === undefined || Object.hasOwn(left, key),
    )
  );
}
