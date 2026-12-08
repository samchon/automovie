import type {
  IAutoMovieHumanBodyCalibration,
  IAutoMovieHumanTrunkConstruction,
  IAutoMovieLoftChain,
} from "@automovie/interface";

import { humanTrunkChainsBuild } from "../trunk-chains/humanTrunkChainsBuild";

/**
 * Materialize the legacy receiver only when that actual geometry is requested.
 * @evidence contracts/common.md#principled-implementation Builds the unchanged two chains from the exact prepared solution and retains the neck's original endpoint owner.
 * @evidence contracts/common.md#clear-and-simple-design The legacy apply wrapper and its explicit receiver observer share this one materializer.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Does not re-solve, re-fit or replace the current original trunk with legacy geometry.
 * @evidence contracts/common.md#meaningful-documentation Distinguishes the legacy receiver from the current source tree.
 * @evidence contracts/performance.md#efficient-algorithms Performs the existing bounded two-chain build only on request.
 * @evidence contracts/performance.md#reuse-equivalent-work Reads the supplied solution without another solver call.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Returns call-owned chain arrays; no persistent receiver is retained here.
 */
export function humanTrunkConstructionLoft(
  prepared: IAutoMovieHumanTrunkConstruction.IPlacement,
): IAutoMovieHumanBodyCalibration {
  const made: IAutoMovieLoftChain[] = humanTrunkChainsBuild(prepared.solution, {
    samples: SAMPLES,
    rule: "sagittal",
  });
  return {
    ...prepared.calibration,
    chains: [
      ...made,
      ...prepared.calibration.chains.filter(
        (chain: IAutoMovieLoftChain): boolean =>
          chain.name !== "trunk" && chain.name !== "upper",
      ),
    ],
  };
}

/**
 * Uniform phases of the chains' rings: two per control point of the 256-control section.
 */
const SAMPLES: number = 512;
