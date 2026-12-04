import type { IAutoMovieLoftChain, IAutoMovieLoftSectionFrame } from "@automovie/interface";
import { readLoftChainFrame } from "../loftChainSampling";

export function frame(
  chain: IAutoMovieLoftChain,
  s: number,
): IAutoMovieLoftSectionFrame {
  return readLoftChainFrame(chain, s);
}
