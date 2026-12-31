import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** Take the arccosine in degrees without evaluating the ratio. */
export function declareMeasureAcos<Dimension extends string>(
  of: IAutoMovieModelDeclaration.IExpression<Dimension>,
): IAutoMovieModelDeclaration.IFunction<Dimension> {
  return { function: "acos", of };
}
