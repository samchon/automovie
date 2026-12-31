import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** Take the cube root without evaluating the operand. */
export function declareMeasureCbrt<Dimension extends string>(
  of: IAutoMovieModelDeclaration.IExpression<Dimension>,
): IAutoMovieModelDeclaration.IFunction<Dimension> {
  return { function: "cbrt", of };
}
