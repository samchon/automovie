import type { IAutoMovieLoftChain } from "@automovie/interface";
import { readLoftChainCoefficients } from "../loftChainSampling";

/** Read the interpolated section coefficients at a station. */
export function coefficients(
  chain: IAutoMovieLoftChain,
  y: number,
): number[] {
  return readLoftChainCoefficients(chain, y);
}
