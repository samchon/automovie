import type { IAutoMovieResolvedMoment } from "@automovie/interface";

/**
 * The second of a moment as a sum over moments that lie at no open share.
 *
 * A share between two moments that lie at shares themselves is opened down to the
 * moments that bound them all. The weights add up to 1.
 *
 * @param seconds Second of each moment that is decided, `null` for one to be found.
 */
export function shareWeights(
  moments: readonly IAutoMovieResolvedMoment[],
  seconds: readonly (number | null)[],
): (moment: number) => ReadonlyMap<number, number> {
  // A pass may share both parents with the next pass. Expand each moment
  // once within this solve, after its parents, without recursing by path.
  const done = new Map<number, ReadonlyMap<number, number>>();
  const visiting = new Set<number>();
  return (moment) => {
    const pending = [moment];
    while (pending.length) {
      const at = pending.pop()!;
      if (done.has(at)) continue;
      const { between } = moments[at]!;
      if (between === null || seconds[at] !== null) {
        done.set(at, new Map([[at, 1]]));
        visiting.delete(at);
        continue;
      }
      const { from, to, share } = between;
      const one = done.get(from);
      const other = done.get(to);
      if (!one || !other) {
        if (visiting.has(at)) {
          // Guard malformed cyclic direct inputs by grounding the cycle vertex.
          done.set(at, new Map([[at, 1]]));
          visiting.delete(at);
          continue;
        }
        visiting.add(at);
        pending.push(at);
        if (!other && !visiting.has(to)) pending.push(to);
        if (!one && !visiting.has(from)) pending.push(from);
        continue;
      }
      const weights = new Map<number, number>();
      for (const [key, weight] of one) weights.set(key, weight * (1 - share));
      for (const [key, weight] of other)
        weights.set(key, (weights.get(key) ?? 0) + weight * share);
      done.set(at, weights);
      visiting.delete(at);
    }
    return done.get(moment)!;
  };
}
