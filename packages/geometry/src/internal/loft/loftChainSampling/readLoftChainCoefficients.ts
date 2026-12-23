
import { hermite } from "./hermite";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";

/** Interpolate a chain's section coefficients at a station. */
export function readLoftChainCoefficients(
  chain: IAutoMovieLoftChain,
  y: number,
  bracket?: readonly [number, number],
): number[] {
  return hermite(chain, y, false, undefined, bracket);
}
