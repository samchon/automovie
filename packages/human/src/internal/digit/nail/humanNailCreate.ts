import type { IAutoMovieHumanNail } from "@automovie/interface";

import type { IHumanNailSolverParams } from "../../limbs/nails/IHumanNailSolverParams";
import { buildHumanNail } from "../../limbs/nails/buildHumanNail";

/**
 * Construct one digit's nail unit via the general parameterized nail builder
 * (`buildHumanNail`).
 *
 * When `solver` is omitted, derives a scale-invariant geometric discretization
 * default (`skinFitRmsMm = 0.25 * proportions.thickness`, quarter-roll-width
 * relief net sampling, 2-degree ring discretization, 9-station rigid frame)
 * free of any single-specimen constant.
 */
export function humanNailCreate(
  name: string,
  bed: string,
  segment: IAutoMovieHumanNail.IFrame,
  skin: IAutoMovieHumanNail.ISkin,
  proportions: IAutoMovieHumanNail.IProportions,
  margin: number,
  spread: number,
  solver?: IHumanNailSolverParams,
): IAutoMovieHumanNail.INail {
  const resolvedSolver: IHumanNailSolverParams = solver ?? {
    skinFitRmsMm: 0.25 * proportions.thickness,
    netCellPerRampHalf: 0.5,
    bedDepthOverFold: 0,
    rampHalfOverFold: 2,
    ringSamples: 180,
    bedFrameStations: 9,
  };
  return buildHumanNail(
    name,
    bed,
    segment,
    skin,
    proportions,
    margin,
    spread,
    resolvedSolver,
  );
}
