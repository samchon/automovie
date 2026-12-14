import { AutoMovieCoreNaturalSpline } from "@automovie/core";
import type {
  IAutoMovieHumanArmPrior,
  IAutoMovieHumanHandStarField,
  IAutoMovieNaturalCubicSpline,
} from "@automovie/interface";

/** Compile a star. */
export function humanHandStar(
  field: IAutoMovieHumanArmPrior.IStar,
): IAutoMovieHumanHandStarField {
  const count: number = field.series[0]!.length;
  return {
    stations: field.stations,
    splines: Array.from(
      { length: count },
      (_: unknown, k: number): IAutoMovieNaturalCubicSpline =>
        AutoMovieCoreNaturalSpline.create(
          field.stations,
          field.series.map((row: readonly number[]): number => row[k]!),
        ),
    ),
  };
}
