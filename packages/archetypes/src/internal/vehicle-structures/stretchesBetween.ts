/**
 * What is left of a wall between its openings, from the lower end to the
 * higher. Openings may come in any order, and those that overlap count as one.
 *
 * @param start Where the wall begins.
 * @param end Where it ends.
 * @param openings From where to where each opening goes.
 */
export function stretchesBetween(
  start: number,
  end: number,
  openings: readonly (readonly [number, number])[],
): (readonly [number, number])[] {
  const stretches: (readonly [number, number])[] = [];
  let from: number = start;
  for (const [low, high] of [...openings].sort(([a], [b]) => a - b)) {
    const to: number = Math.min(low, end);
    if (to > from) stretches.push([from, to]);
    from = Math.max(from, high);
  }
  if (end > from) stretches.push([from, end]);
  return stretches;
}
