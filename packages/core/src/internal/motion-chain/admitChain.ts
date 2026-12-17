import type { IAutoMovieMotionChain } from "@automovie/interface";

/**
 * Refuse an empty chain.
 */
export function admitChain(
  chain: readonly IAutoMovieMotionChain.ILink[],
): void {
  if (chain.length === 0)
    throw new RangeError(
      "A chain solve needs at least one link and one articulation per link",
    );
}
