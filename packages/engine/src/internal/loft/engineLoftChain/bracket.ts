import type { IAutoMovieLoftChain } from "@automovie/interface";
import { readLoftChainLayerBracket } from "../loftChainSampling";

/** Read the indices of the layers bracketing a station. */
export function bracket(
  chain: IAutoMovieLoftChain,
  s: number,
): [number, number] {
  return readLoftChainLayerBracket(chain, s);
}
