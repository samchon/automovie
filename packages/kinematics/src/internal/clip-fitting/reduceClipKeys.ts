/**
 * The samples that are kept as keys so that every other one lies within the errors.
 *
 * Start at the middle, where a smooth interpolation often misses most.
 * Interleave both ends so a split costs at most four times the size
 * of its smaller child even for a miss next to a key. An index can be
 * on that side only logarithmically often. Accepted intervals read all
 * their samples once.
 *
 * @reference [ozz-animation](https://github.com/guillaumeblanc/ozz-animation): recursive Ramer-Douglas-Peucker keyframe decimation.
 * @param firm Samples that are keys in any case, rising, with both ends.
 * @param error Error of a sample between two keys over the greatest one that is allowed.
 */
export function reduceClipKeys(
  firm: readonly number[],
  error: (from: number, to: number, at: number) => number,
): readonly number[] {
  const kept: Set<number> = new Set(firm);
  const open: (readonly [from: number, to: number])[] = firm.slice(1).map(
    (to, index) => [firm[index]!, to],
  );
  for (let pair = open.pop(); pair; pair = open.pop()) {
    const [from, to] = pair;
    let split = -1;
    // The left half gets the extra sample when the count is odd.
    // Alternate halves, visiting opposite edges of each half in turn.
    let left = from;
    let right = to;
    let low = Math.floor((from + to) / 2);
    let high = low + 1;
    for (let offset = 0; offset < to - from - 1; ++offset) {
      const part = offset % 4;
      const at = part === 0 ? low-- : part === 1 ? --right : part === 2 ? ++left : high++;
      if (error(from, to, at) <= 1) continue;
      split = at;
      break;
    }
    if (split < 0) continue;
    kept.add(split);
    open.push([from, split], [split, to]);
  }
  return [...kept].sort((one, other) => one - other);
}
