import { AutoMovieEngineNaturalSpline } from "@automovie/engine";
import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";
import { AutoMovieHumanLegPrior } from "../../../generation/AutoMovieHumanLegPrior";

export function axisCurves(): IAutoMovieNaturalCubicSpline[] {
  return [
    AutoMovieHumanLegPrior.PRIOR.lateral.offset,
    AutoMovieHumanLegPrior.PRIOR.lateral.leg,
    AutoMovieHumanLegPrior.PRIOR.lateral.hip,
    AutoMovieHumanLegPrior.PRIOR.lateral.sex,
  ].map(
    (values: readonly number[]): IAutoMovieNaturalCubicSpline =>
      AutoMovieEngineNaturalSpline.create(
        AutoMovieHumanLegPrior.PRIOR.stations,
        values,
      ),
  );
}
