import type {
  IAutoMovieGeometryError,
  IAutoMovieHumanBodyCalibration,
  IAutoMovieHumanTrunkConstruction,
  IAutoMovieLoftChain,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanTrunkChainsBuild } from "../trunk-chains/humanTrunkChainsBuild";

/**
 * Materialize the legacy receiver only when that actual geometry is requested.
 */
export function humanTrunkConstructionLoft(
  prepared: IAutoMovieHumanTrunkConstruction.IPlacement,
): IAutoMovieResult<IAutoMovieHumanBodyCalibration, IAutoMovieGeometryError, null> {
  const made = humanTrunkChainsBuild(prepared.solution, {
    samples: SAMPLES,
    rule: "sagittal",
  });
  if (!made.success) return made;
  return {
    success: true,
    value: {
      ...prepared.calibration,
      chains: [
        made.value.trunk,
        made.value.upper,
        ...prepared.calibration.chains.filter(
          (chain: IAutoMovieLoftChain): boolean =>
            chain.name !== "trunk" && chain.name !== "upper",
        ),
      ],
    },
  };
}

/**
 * Uniform phases of the chains' rings: two per control point of the 256-control section.
 */
const SAMPLES: number = 512;
