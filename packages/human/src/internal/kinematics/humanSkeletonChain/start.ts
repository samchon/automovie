import type { IAutoMovieLoftChain } from "@automovie/interface";

export function start(chain: IAutoMovieLoftChain): number {
  return chain.layers[0]!.y;
}
