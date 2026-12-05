/**
 * Compare deterministic plain observations without persisting them.
 */
export function same(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) return true;
  if (
    typeof left !== "object" ||
    left === null ||
    typeof right !== "object" ||
    right === null
  )
    return false;
  const entries: [string, unknown][] = Object.entries(left);
  return (
    entries.length === Object.keys(right).length &&
    entries.every(
      ([key, value]: [string, unknown]): boolean =>
        Object.prototype.hasOwnProperty.call(right, key) &&
        same(value, (right as Record<string, unknown>)[key]),
    )
  );
}
