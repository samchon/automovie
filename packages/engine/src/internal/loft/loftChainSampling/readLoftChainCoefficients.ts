import type { IAutoMovieLoftChain } from "@automovie/interface";

import { hermite } from "./hermite";

export function readLoftChainCoefficients(
  chain: IAutoMovieLoftChain,
  y: number,
): number[] {
  return hermite(chain, y, false);
}
