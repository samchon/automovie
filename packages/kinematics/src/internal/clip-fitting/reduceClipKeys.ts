/**
 * The samples that are kept as keys so that every other one lies within the errors.
 *
 * Start at the middle, where a smooth interpolation often misses most.
 * Interleave both ends so a split costs at most four times the size
 * of its smaller child even for a miss next to a key. An index can be
 * on that side only logarithmically often. Accepted intervals read all
 * their samples once.
 *
 * Local merge passes then eliminate every single-deletion-redundant non-firm
 * key without re-probing any pair already proved infeasible.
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
  // Record every pair already proved infeasible so neither direction re-probes it.
  const failed = new Map<number, Set<number>>();
  const markFailed = (a: number, b: number): void => {
    let ends = failed.get(a);
    if (ends === undefined) failed.set(a, (ends = new Set()));
    ends.add(b);
  };
  const isFailed = (a: number, b: number): boolean =>
    failed.get(a)?.has(b) === true;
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
      const measured = error(from, to, at);
      if (measured <= 1) continue;
      split = at;
      break;
    }
    if (split < 0) continue;
    markFailed(from, to);
    kept.add(split);
    open.push([from, split], [split, to]);
  }
  if (kept.size === firm.length) return firm;
  const order = [...kept].sort((a, b) => a - b);
  // A split can become redundant when a shorter child finds a corner next to a long hold,
  // or between adjacent equal-gap spans whose combined span fits better than the two halves.
  // Probe the dropped key first for 1-probe early rejection, skip pairs already proved
  // infeasible, and repeat only while a pass deletes at least one key so every surviving
  // non-firm key is single-deletion irreducible.
  const join = (direction: -1 | 1): boolean => {
    let changed = false;
    let prior = direction === 1 ? 0 : order.length - 1;
    for (let i = prior + direction; i > 0 && i + 1 < order.length; i += direction) {
      const current = order[i]!;
      if (!kept.has(current)) continue;
      let next = i + direction;
      while (!kept.has(order[next]!)) next += direction;
      const a = order[prior]!;
      const b = order[next]!;
      const leftGap = Math.abs(current - a);
      const rightGap = Math.abs(b - current);
      if (!required.has(current) && leftGap <= rightGap) {
        const start = Math.min(a, b);
        const end = Math.max(a, b);
        if (!isFailed(start, end)) {
          let ok = error(start, end, current) <= 1;
          for (let at = start + 1; ok && at < end; ++at) {
            if (at === current) continue;
            if (!(error(start, end, at) <= 1)) {
              ok = false;
              break;
            }
          }
          if (ok) {
            kept.delete(current);
            changed = true;
            continue;
          }
          markFailed(start, end);
        }
      }
      prior = i;
    }
    return changed;
  };
  let changed = true;
  while (changed) {
    const forward = join(1);
    const backward = join(-1);
    changed = forward || backward;
  }
  return order.filter((i) => kept.has(i));
}
