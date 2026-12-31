import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** Take the arctangent in degrees without evaluating the ratio. */
export function declareMeasureAtan<Dimension extends string>(
  of: IAutoMovieModelDeclaration.IExpression<Dimension>,
): IAutoMovieModelDeclaration.IFunction<Dimension> {
  return { function: "atan", of };
}
