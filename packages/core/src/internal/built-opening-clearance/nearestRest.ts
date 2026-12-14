/*
 * The least-magnitude travel, preferring the positive one on a tie, or null.
 */
export function nearestRest(travels: readonly number[]): number | null {
  let best: number | null = null;
  for (const travel of travels)
    if (
      best === null ||
      Math.abs(travel) < Math.abs(best) ||
      (Math.abs(travel) === Math.abs(best) && travel > best)
    )
      best = travel;
  return best;
}
