import { AutoMovieCoreNaturalSpline } from "@automovie/core";
import type {
  IAutoMovieHumanHandStarField,
  IAutoMovieNaturalCubicSpline,
} from "@automovie/interface";

/** Harmonic coefficients at one station, held past the ends. */
export function humanHandStarSlice(
  field: IAutoMovieHumanHandStarField,
  a: number,
): number[] {
  const held: number = Math.min(
    field.stations[field.stations.length - 1]!,
    Math.max(field.stations[0]!, a),
  );
  return field.splines.map(
    (s: IAutoMovieNaturalCubicSpline): number =>
      AutoMovieCoreNaturalSpline.evaluate(s, held),
  );
}
