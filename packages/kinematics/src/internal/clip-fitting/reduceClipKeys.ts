/**
 * The samples that are kept as keys so that every other one lies within the errors.
 *
 * Between two keys the sample with the greatest error becomes a key, and both sides are
 * read again, until none is above 1. It ends, because each round makes a sample a key.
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
    let greatest: number = 1;
    let split: number = -1;
    for (let at: number = from + 1; at < to; ++at) {
      const found: number = error(from, to, at);
      if (found <= greatest) continue;
      greatest = found;
      split = at;
    }
    if (split < 0) continue;
    kept.add(split);
    open.push([from, split], [split, to]);
  }
  return [...kept].sort((one, other) => one - other);
}
