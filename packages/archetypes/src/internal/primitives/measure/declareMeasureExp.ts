import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** Take the exponential without evaluating the operand. */
export function declareMeasureExp<Dimension extends string>(
  of: IAutoMovieModelDeclaration.IExpression<Dimension>,
): IAutoMovieModelDeclaration.IFunction<Dimension> {
  return { function: "exp", of };
}
