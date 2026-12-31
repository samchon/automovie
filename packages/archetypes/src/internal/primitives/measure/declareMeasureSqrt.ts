import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** Take the square root without evaluating the operand. */
export function declareMeasureSqrt<Dimension extends string>(
  of: IAutoMovieModelDeclaration.IExpression<Dimension>,
): IAutoMovieModelDeclaration.IFunction<Dimension> {
  return { function: "sqrt", of };
}
