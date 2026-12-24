/** The second of a moment from its weights over the moments around it. */
export function shareSecond(
  weights: ReadonlyMap<number, number>,
  seconds: ArrayLike<number>,
): number {
  let second: number = 0;
  for (const [moment, weight] of weights) second += weight * seconds[moment];
  return second;
}
