import { AutoMovieGeometryLoftChainSamplingOperations } from "../../../operations/AutoMovieGeometryLoftChainSamplingOperations";

import type { ILegacyPhaseResult } from "./ILegacyPhaseResult";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";

const readLoftChainSection = AutoMovieGeometryLoftChainSamplingOperations.readLoftChainSection;

/** Read the coefficient basis value and its first phase derivative. */
export function legacyPhase(
  chain: IAutoMovieLoftChain,
  coefficients: number[],
  phase: number,
): ILegacyPhaseResult {
  const q: [number, number, number, number] = readLoftChainSection(
    chain,
    coefficients,
    phase,
  );
  return { p: [q[0], q[1]], t: [q[2], q[3]] };
}
