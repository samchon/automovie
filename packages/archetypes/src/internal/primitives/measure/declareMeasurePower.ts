import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** Raise a base to an exponent without evaluating either operand. */
export function declareMeasurePower<Dimension extends string>(
  base: IAutoMovieModelDeclaration.IExpression<Dimension>,
  exponent: IAutoMovieModelDeclaration.IExpression<Dimension>,
): IAutoMovieModelDeclaration.IArithmetic<Dimension> {
  return { operator: "^", left: base, right: exponent };
}
