/**
 * The value that differs by whole turns from `value` and lies nearest to a range, the one
 * with the fewest turns among equals.
 *
 * @param whole One whole turn in the unit of the value.
 */
export function nearestTurn(
  value: number,
  [least, most]: readonly [number, number],
  whole: number,
): number {
  const miss = (one: number): number => Math.max(0, least - one, one - most);
  if (miss(value) === 0) return value;
  // A finite bound decides on the side on which the value lies.
  const from: number = value < least ? least : most;
  const count: number = Math.floor((from - value) / whole);
  return [value + count * whole, value + (count + 1) * whole].reduce(
    (best, one) => (miss(one) < miss(best) || (miss(one) === miss(best) && Math.abs(one) < Math.abs(best))
      ? one
      : best),
    value,
  );
}
