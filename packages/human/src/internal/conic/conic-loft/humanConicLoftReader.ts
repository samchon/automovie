import { AutoMovieCoreNaturalSpline } from "@automovie/core";
import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieNaturalCubicSpline,
} from "@automovie/interface";

/** The family's field vector at one station. */
export function humanConicLoftReader(
  family: Pick<IAutoMovieHumanConicLoft.IFamily, "knots" | "values">,
): (s: number) => number[] {
  const splines: IAutoMovieNaturalCubicSpline[] = family.values.map(
    (field: number[]): IAutoMovieNaturalCubicSpline =>
      AutoMovieCoreNaturalSpline.create(family.knots, field),
  );
  return (s: number): number[] =>
    splines.map((spline: IAutoMovieNaturalCubicSpline): number =>
      AutoMovieCoreNaturalSpline.evaluate(spline, s),
    );
}
