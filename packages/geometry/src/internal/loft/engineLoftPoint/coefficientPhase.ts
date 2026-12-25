import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import * as AutoMovieGeometryLoftChainSamplingOperations from "../../../operations/AutoMovieGeometryLoftChainSamplingOperations";
import type { ICoefficientPhaseResult } from "./ICoefficientPhaseResult";

const readLoftChainSection = AutoMovieGeometryLoftChainSamplingOperations.readLoftChainSection;

/** Read the coefficient basis value and its first phase derivative. */
export function coefficientPhase(
  chain: IAutoMovieLoftChain,
  coefficients: number[],
  phase: number,
): ICoefficientPhaseResult {
  const q: [number, number, number, number] = readLoftChainSection(
    chain,
    coefficients,
    phase,
  );
  return { p: [q[0], q[1]], t: [q[2], q[3]] };
}
