import type { IAutoMovieLoftChain } from "@automovie/interface";

/** Last station of a chain. */
export function humanSkeletonChainStop(chain: IAutoMovieLoftChain): number {
  return chain.layers[chain.layers.length - 1]!.y;
}
