import type { IAutoMovieLoftChain } from "@automovie/interface";
import { readLoftChainDerivative } from "../loftChainSampling";

/** Read the station derivative of the section coefficients. */
export function derivative(chain: IAutoMovieLoftChain, s: number): number[] {
  return readLoftChainDerivative(chain, s);
}
