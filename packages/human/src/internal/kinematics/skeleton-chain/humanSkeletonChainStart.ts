import type { IAutoMovieLoftChain } from "@automovie/interface";

/** First station of a chain. */
export function humanSkeletonChainStart(chain: IAutoMovieLoftChain): number {
  return chain.layers[0]!.y;
}
