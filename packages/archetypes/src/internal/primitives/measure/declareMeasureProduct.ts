import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** Multiply two or more factors from left to right without evaluating them. */
export function declareMeasureProduct<Dimension extends string>(
  factors: readonly [
    IAutoMovieModelDeclaration.IExpression<Dimension>,
    IAutoMovieModelDeclaration.IExpression<Dimension>,
    ...IAutoMovieModelDeclaration.IExpression<Dimension>[],
  ],
): IAutoMovieModelDeclaration.IArithmetic<Dimension> {
  let total: IAutoMovieModelDeclaration.IArithmetic<Dimension> = {
    operator: "*",
    left: factors[0]!,
    right: factors[1]!,
  };
  for (let index = 2; index < factors.length; ++index) {
    total = { operator: "*", left: total, right: factors[index]! };
  }
  return total;
}
