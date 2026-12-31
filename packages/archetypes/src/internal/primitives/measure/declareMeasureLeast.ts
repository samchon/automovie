import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** Choose the least of two or more measurements without evaluating them. */
export function declareMeasureLeast<Dimension extends string>(
  values: readonly [
    IAutoMovieModelDeclaration.IExpression<Dimension>,
    IAutoMovieModelDeclaration.IExpression<Dimension>,
    ...IAutoMovieModelDeclaration.IExpression<Dimension>[],
  ],
): IAutoMovieModelDeclaration.IArithmetic<Dimension> {
  let least: IAutoMovieModelDeclaration.IArithmetic<Dimension> = {
    operator: "min",
    left: values[0]!,
    right: values[1]!,
  };
  for (let index = 2; index < values.length; ++index) {
    least = { operator: "min", left: least, right: values[index]! };
  }
  return least;
}
