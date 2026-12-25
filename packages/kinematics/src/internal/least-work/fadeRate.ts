/**
 * Tell how a rate runs out over a time that is 1, with an even rise and an even fall of its
 * change.
 *
 * @returns The way that is gone, 1/2 at the end, and what is left of the rate.
 */
export function fadeRate(time: number): readonly [way: number, rate: number] {
  const rest: number = Math.max(0, 1 - time);
  return time <= 0.5
    ? [time - (2 / 3) * time * time * time, 1 - 2 * time * time]
    : [0.5 - (2 / 3) * rest * rest * rest, 2 * rest * rest];
}
