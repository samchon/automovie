import type { IAutoMovieLoftChain } from "@automovie/interface";
import { readLoftChainLift } from "../loftChainSampling";

export function lift(chain: IAutoMovieLoftChain, s: number): number[] | null {
  return readLoftChainLift(chain, s);
}
