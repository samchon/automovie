import type { IAutoMovieLoftChain } from "@automovie/interface";

import { hermite } from "./hermite";

/** Interpolate a chain's section coefficients at a station. */
export function readLoftChainCoefficients(
  chain: IAutoMovieLoftChain,
  y: number,
): number[] {
  return hermite(chain, y, false);
}
