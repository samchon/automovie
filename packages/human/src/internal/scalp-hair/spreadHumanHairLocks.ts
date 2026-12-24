/**
 * Choose the follicles farthest from each other, one per lock.
 *
 * @reference charbaby src/charbaby/hair/qc_artist_grooms.py at 047e164d (MIT),
 *   the leader selection of both cuts.
 *
 * @param starts Follicles from the centre of the head.
 * @param size Number of locks.
 * @param pool Leading follicles to choose from.
 */
export function spreadHumanHairLocks(
  starts: Float64Array,
  size: number,
  pool: number,
): readonly number[] {
  const chosen: number[] = [0];
  const gaps: Float64Array = new Float64Array(pool).fill(Infinity);
  while (chosen.length < size) {
    const last: number = 3 * chosen[chosen.length - 1]!;
    let far: number = 0;
    for (let i: number = 0; i < pool; ++i) {
      gaps[i] = Math.min(gaps[i]!, Math.hypot(
        starts[3 * i]! - starts[last]!, starts[3 * i + 1]! - starts[last + 1]!, starts[3 * i + 2]! - starts[last + 2]!,
      ));
      if (gaps[i]! > gaps[far]!) far = i;
    }
    chosen.push(far);
  }
  return chosen;
}
