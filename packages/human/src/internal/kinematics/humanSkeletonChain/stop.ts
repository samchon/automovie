import type { IAutoMovieLoftChain } from "@automovie/interface";

export function stop(chain: IAutoMovieLoftChain): number {
  return chain.layers[chain.layers.length - 1]!.y;
}
