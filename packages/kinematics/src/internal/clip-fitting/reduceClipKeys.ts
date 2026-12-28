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
  const required = new Set(firm);
  const kept = new Set(firm);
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
  if (kept.size === firm.length) return firm;
  const order = [...kept].sort((a, b) => a - b);
  // A split can become redundant when a shorter child finds a corner
  // next to a long or equal hold. Join in the direction of non-decreasing
  // gaps, proving every sample again. Charge each proposal to the untouched
  // right-hand (or left-hand) gap. These gaps are disjoint, so either pass
  // costs at most 2N.
  const join = (direction: -1 | 1): void => {
    let prior = direction === 1 ? 0 : order.length - 1;
    for (let i = prior + direction; i > 0 && i + 1 < order.length; i += direction) {
      const current = order[i]!;
      if (!kept.has(current)) continue;
      let next = i + direction;
      while (!kept.has(order[next]!)) next += direction;
      const a = order[prior]!;
      const b = order[next]!;
      if (!required.has(current) && Math.abs(current - a) <= Math.abs(b - current)) {
        const start = Math.min(a, b);
        const end = Math.max(a, b);
        let at = start + 1;
        while (at < end && error(start, end, at) <= 1) ++at;
        if (at === end) {
          kept.delete(current);
          continue;
        }
      }
      prior = i;
    }
  };
  join(1);
  join(-1);
  return order.filter((i) => kept.has(i));
}
