/** Whether two key-time arrays hold the same times, signed zero included. */
export function sameTrackTimes(
  left: readonly number[],
  right: readonly number[],
): boolean {
  if (left.length !== right.length) return false;
  for (let i: number = 0; i < left.length; ++i)
    if (!Object.is(left[i], right[i])) return false;
  return true;
}
