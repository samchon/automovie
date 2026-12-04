import type { IAutoMovieLoftChain } from "@automovie/interface";
import { readLoftChainSection } from "../loftChainSampling";

export function section(
  chain: IAutoMovieLoftChain,
  coefficients: readonly number[],
  t: number,
): [number, number, number, number] {
  return readLoftChainSection(chain, coefficients, t);
}
