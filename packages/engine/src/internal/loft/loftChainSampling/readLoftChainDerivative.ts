import type { IAutoMovieLoftChain } from "@automovie/interface";

import { hermite } from "./hermite";

export function readLoftChainDerivative(chain: IAutoMovieLoftChain, s: number): number[] {
  return hermite(chain, s, true);
}
