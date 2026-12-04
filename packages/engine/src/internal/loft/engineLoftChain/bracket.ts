import type { IAutoMovieLoftChain } from "@automovie/interface";
import { readLoftChainLayerBracket } from "../loftChainSampling";

export function bracket(
  chain: IAutoMovieLoftChain,
  s: number,
): [number, number] {
  return readLoftChainLayerBracket(chain, s);
}
