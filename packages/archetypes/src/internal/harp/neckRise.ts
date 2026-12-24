import type { AutoMovieArchetypeHarp } from "../../models/music/AutoMovieArchetypeHarp";

/**
 * How far a neck's middle lies over the straight line at a share of its way,
 * straight between one bend and the next.
 *
 * @param bends Two or more bends in order, the first at 0 and the last at 1.
 * @param at Share of the way, from 0 to 1.
 */
export function neckRise(
  bends: readonly AutoMovieArchetypeHarp.INeckPoint[],
  at: number,
): number {
  const next = Math.max(
    1,
    bends.findIndex((bend) => bend.at >= at),
  );
  const low = bends[next - 1]!;
  const high = bends[next]!;
  return low.rise +
    ((high.rise -
    low.rise) *
    (at -
    low.at)) / (high.at -
    low.at);
}
