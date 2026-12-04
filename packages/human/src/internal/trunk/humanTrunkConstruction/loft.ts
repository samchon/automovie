import type { IAutoMovieHumanBodyCalibration, IAutoMovieHumanTrunkConstruction, IAutoMovieLoftChain } from "@automovie/interface";
import { AutoMovieHumanTrunkChains } from "../../../generation/AutoMovieHumanTrunkChains";

export function loft(
  prepared: IAutoMovieHumanTrunkConstruction.IPlacement,
): IAutoMovieHumanBodyCalibration {
  const made: IAutoMovieLoftChain[] = AutoMovieHumanTrunkChains.build(
    prepared.solution,
    { samples: SAMPLES, rule: "sagittal" },
  );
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

/*
 * Uniform phases of the chains' rings: two per control point of the 256-control section.
 */
const SAMPLES: number = 512;
