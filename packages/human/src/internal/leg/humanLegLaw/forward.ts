import type { IAutoMovieHumanLegConstruction, IAutoMovieHumanLegPrior } from "@automovie/interface";
import { AutoMovieHumanLegPrior } from "../../../generation/AutoMovieHumanLegPrior";

export function forward(
  inputs: IAutoMovieHumanLegConstruction.IInputs,
): number {
  const line: IAutoMovieHumanLegPrior.IAnkle =
    AutoMovieHumanLegPrior.PRIOR.ankle;
  return (
    (line.offset +
      line.fat * inputs.fat +
      line.muscularity * inputs.muscularity) *
    inputs.scale
  );
}
