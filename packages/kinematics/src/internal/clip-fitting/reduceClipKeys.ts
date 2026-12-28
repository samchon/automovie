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
  // Record pairs already proved infeasible and accepted leaves whose worst error hit the
  // tolerance ceiling (1). Equal-gap merges probe adjacent spans whenever at least one
  // leaf has slack (< 1), allowing nonzero equal-half-error merges while preserving the
  // exact count - 1 probe lower bound on saturated equal-gap subdivisions (such as t^4).
  const failed = new Map<number, Set<number>>();
  const saturatedLeaf = new Map<number, Set<number>>();
  const markPair = (table: Map<number, Set<number>>, a: number, b: number): void => {
    let ends = table.get(a);
    if (ends === undefined) table.set(a, (ends = new Set()));
    ends.add(b);
  };
  const hasPair = (table: Map<number, Set<number>>, a: number, b: number): boolean =>
    table.get(a)?.has(b) === true;
  const open: (readonly [from: number, to: number])[] = firm.slice(1).map(
    (to, index) => [firm[index]!, to],
  );
  for (let pair = open.pop(); pair; pair = open.pop()) {
    const [from, to] = pair;
    let split = -1;
    let worst = 0;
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
      if (measured <= 1) {
        if (measured > worst) worst = measured;
        continue;
      }
      split = at;
      break;
    }
    if (split < 0) {
      if (worst >= 1) markPair(saturatedLeaf, from, to);
      continue;
    }
    markPair(failed, from, to);
    kept.add(split);
    open.push([from, split], [split, to]);
  }
  if (kept.size === firm.length) return firm;
  const order = [...kept].sort((a, b) => a - b);
  // A split can become redundant when a shorter child finds a corner
  // next to a long hold, or between adjacent equal-gap spans where a single
  // span fits better than the two halves. Charge each proposal to a disjoint
  // right-hand (or left-hand) gap, probe the dropped key first for fast
  // rejection, and skip pairs already proved infeasible.
  const join = (direction: -1 | 1): void => {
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
      const eligible = leftGap < rightGap || (
        leftGap === rightGap && !(
          hasPair(saturatedLeaf, Math.min(a, current), Math.max(a, current)) &&
          hasPair(saturatedLeaf, Math.min(current, b), Math.max(current, b))
        )
      );
      if (!required.has(current) && eligible) {
        const start = Math.min(a, b);
        const end = Math.max(a, b);
        if (!hasPair(failed, start, end)) {
          let worst = error(start, end, current);
          let ok = worst <= 1;
          for (let at = start + 1; ok && at < end; ++at) {
            if (at === current) continue;
            const measured = error(start, end, at);
            if (!(measured <= 1)) {
              ok = false;
              break;
            }
            if (measured > worst) worst = measured;
          }
          if (ok) {
            if (worst >= 1) markPair(saturatedLeaf, start, end);
            kept.delete(current);
            continue;
          }
          markPair(failed, start, end);
        }
      }
      prior = i;
    }
  };
  join(1);
  join(-1);
  return order.filter((i) => kept.has(i));
}
