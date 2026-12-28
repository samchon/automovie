/**
 * The samples that are kept as keys so that every other one lies within the errors.
 *
 * Visit samples from both ends and stop at the first miss. Each split
 * costs at most twice the size of its smaller child. An index can be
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
    for (let offset = 0; offset < to - from - 1; ++offset) {
      const at = offset % 2 ? to - (offset + 1) / 2 : from + 1 + offset / 2;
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
