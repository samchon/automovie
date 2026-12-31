import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** Take the natural logarithm without evaluating the operand. */
export function declareMeasureLn<Dimension extends string>(
  of: IAutoMovieModelDeclaration.IExpression<Dimension>,
): IAutoMovieModelDeclaration.IFunction<Dimension> {
  return { function: "ln", of };
}
