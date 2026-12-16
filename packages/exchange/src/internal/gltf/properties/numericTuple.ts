/**
 * Copies a numeric tuple or its fallback.
 *
 * A supplied tuple must match the fallback length. Invalid entries throw with
 * their path.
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
