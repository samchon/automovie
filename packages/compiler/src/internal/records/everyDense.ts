/**
 * Whether every index of an array is present and satisfies the predicate.
 *
 * Sparse holes fail: an index must be an own property of the array.
 */
export function everyDense(
  items: readonly unknown[],
  predicate: (item: unknown) => boolean,
): boolean {
  for (let i: number = 0; i < items.length; ++i)
    if (!Object.hasOwn(items, i) || !predicate(items[i])) return false;
  return true;
}
