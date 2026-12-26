/**
 * Freeze plain data in place, with all that it holds.
 *
 * A level that is frozen already says nothing about what it holds, so that is looked at too.
 *
 * @returns False when it holds a typed array, which cannot be frozen. The object itself is
 *   then not frozen here.
 */
export function freezeData(value: unknown): boolean {
  if (!value || typeof value !== "object") return true;
  if (ArrayBuffer.isView(value) || !Object.values(value).every(freezeData))
    return false;
  Object.freeze(value);
  return true;
}
