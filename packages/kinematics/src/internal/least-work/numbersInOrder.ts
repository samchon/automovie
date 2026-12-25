/** List the numbers of a map from the least of its values to the greatest. */
export function numbersInOrder(
  places: ReadonlyMap<number, number>,
): readonly number[] {
  return [...places].sort((a, b): number => a[1] - b[1]).map(
    ([number]): number => number,
  );
}
