/*
 * Read a numeric glTF tuple, or copy its default when omitted.
 *
 * Undefined copies the caller's fallback. A present value must be an array of
 * the same length whose entries are JSON numbers, or this throws with the
 * field/index path. Both branches return a fresh array.
 */
export function numericTuple(
  value: unknown,
  path: string,
  fallback: readonly number[],
): number[] {
  if (value === undefined) return [...fallback];
  if (Array.isArray(value) === false || value.length !== fallback.length)
    throw new Error(`${path} must contain exactly ${fallback.length} numbers.`);
  return (value as unknown[]).map((entry: unknown, index: number): number => {
    if (typeof entry !== "number")
      throw new Error(`${path}[${index}] must be a number.`);
    return entry;
  });
}
