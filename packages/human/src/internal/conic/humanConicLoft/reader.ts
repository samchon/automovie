import { AutoMovieEngineNaturalSpline } from "@automovie/engine";
import type { IAutoMovieHumanConicLoft, IAutoMovieNaturalCubicSpline } from "@automovie/interface";

export function reader(
  family: Pick<IAutoMovieHumanConicLoft.IFamily, "knots" | "values">,
): (s: number) => number[] {
  const splines: IAutoMovieNaturalCubicSpline[] = family.values.map(
    (field: number[]): IAutoMovieNaturalCubicSpline =>
      AutoMovieEngineNaturalSpline.create(family.knots, field),
  );
  return (s: number): number[] =>
    splines.map((spline: IAutoMovieNaturalCubicSpline): number =>
      AutoMovieEngineNaturalSpline.evaluate(spline, s),
    );
}
