import type {
  IAutoMovieHumanLegConstruction,
  IAutoMovieHumanLegPrior,
} from "@automovie/interface";

import { HUMAN_LEG_PRIOR_PRIOR } from "../leg-prior/HUMAN_LEG_PRIOR_PRIOR";

/** The ankle centre ahead of the origin, calibration mm. */
export function humanLegLawForward(
  inputs: IAutoMovieHumanLegConstruction.IInputs,
): number {
  const line: IAutoMovieHumanLegPrior.IAnkle =
    HUMAN_LEG_PRIOR_PRIOR.ankle;
  return (
    (line.offset +
      line.fat * inputs.fat +
      line.muscularity * inputs.muscularity) *
    inputs.scale
  );
}
