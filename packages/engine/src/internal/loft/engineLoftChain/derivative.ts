import type { IAutoMovieLoftChain } from "@automovie/interface";
import { readLoftChainDerivative } from "../loftChainSampling";

export function derivative(chain: IAutoMovieLoftChain, s: number): number[] {
  return readLoftChainDerivative(chain, s);
}
