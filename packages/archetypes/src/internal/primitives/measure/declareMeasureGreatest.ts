import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** Choose the greatest of two or more measurements without evaluating them. */
export function declareMeasureGreatest<Dimension extends string>(
  values: readonly [
    IAutoMovieModelDeclaration.IExpression<Dimension>,
    IAutoMovieModelDeclaration.IExpression<Dimension>,
    ...IAutoMovieModelDeclaration.IExpression<Dimension>[],
  ],
): IAutoMovieModelDeclaration.IArithmetic<Dimension> {
  let greatest: IAutoMovieModelDeclaration.IArithmetic<Dimension> = {
    operator: "max",
    left: values[0]!,
    right: values[1]!,
  };
  for (let index = 2; index < values.length; ++index) {
    greatest = { operator: "max", left: greatest, right: values[index]! };
  }
  return greatest;
}
