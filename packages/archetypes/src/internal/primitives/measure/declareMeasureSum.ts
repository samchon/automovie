import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** Add two or more terms from left to right without evaluating them. */
export function declareMeasureSum<Dimension extends string>(
  terms: readonly [
    IAutoMovieModelDeclaration.IExpression<Dimension>,
    IAutoMovieModelDeclaration.IExpression<Dimension>,
    ...IAutoMovieModelDeclaration.IExpression<Dimension>[],
  ],
): IAutoMovieModelDeclaration.IArithmetic<Dimension> {
  let total: IAutoMovieModelDeclaration.IArithmetic<Dimension> = {
    operator: "+",
    left: terms[0]!,
    right: terms[1]!,
  };
  for (let index = 2; index < terms.length; ++index) {
    total = { operator: "+", left: total, right: terms[index]! };
  }
  return total;
}
