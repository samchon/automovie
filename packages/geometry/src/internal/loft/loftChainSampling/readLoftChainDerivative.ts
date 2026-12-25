import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import { hermite } from "./hermite";

/** Read the station derivative of a chain's section coefficients. */
export function readLoftChainDerivative(
  chain: IAutoMovieLoftChain,
  s: number,
): number[] {
  return hermite(chain, s, true);
}
