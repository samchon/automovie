/**
 * Freeze plain data in place, with all that it holds.
 *
 * @returns False when it holds a typed array, which cannot be frozen. The object itself is
 *   then left open.
 */
export function freezeData(value: unknown): boolean {
  if (!value || typeof value !== "object" || Object.isFrozen(value)) return true;
  if (ArrayBuffer.isView(value) || !Object.values(value).every(freezeData))
    return false;
  Object.freeze(value);
  return true;
}
