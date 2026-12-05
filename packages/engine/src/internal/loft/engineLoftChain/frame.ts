import type { IAutoMovieLoftChain, IAutoMovieLoftSectionFrame } from "@automovie/interface";
import { readLoftChainFrame } from "../loftChainSampling";

/** Read the section frame at a station. */
export function frame(
  chain: IAutoMovieLoftChain,
  s: number,
): IAutoMovieLoftSectionFrame {
  return readLoftChainFrame(chain, s);
}
