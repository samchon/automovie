import type { IAutoMovieLoftChain } from "@automovie/interface";
import { readLoftChainCoefficients } from "../loftChainSampling";

export function coefficients(
  chain: IAutoMovieLoftChain,
  y: number,
): number[] {
  return readLoftChainCoefficients(chain, y);
}
