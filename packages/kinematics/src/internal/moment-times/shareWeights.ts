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
  moment: number,
): ReadonlyMap<number, number> {
  const weights: Map<number, number> = new Map();
  const open = (at: number, weight: number): void => {
    const { between }: IAutoMovieResolvedMoment = moments[at];
    if (between === null || seconds[at] !== null) {
      weights.set(at, (weights.get(at) ?? 0) + weight);
      return;
    }
    open(between.from, weight * (1 - between.share));
    open(between.to, weight * between.share);
  };
  open(moment, 1);
  return weights;
}
