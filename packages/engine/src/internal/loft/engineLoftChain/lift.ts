import type { IAutoMovieLoftChain } from "@automovie/interface";
import { readLoftChainLift } from "../loftChainSampling";

/**
 * Read the section's normal lift controls at a station, or `null` without lift.
 */
export function lift(chain: IAutoMovieLoftChain, s: number): number[] | null {
  return readLoftChainLift(chain, s);
}
