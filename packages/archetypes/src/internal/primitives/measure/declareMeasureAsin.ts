import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** Take the arcsine in degrees without evaluating the ratio. */
export function declareMeasureAsin<Dimension extends string>(
  of: IAutoMovieModelDeclaration.IExpression<Dimension>,
): IAutoMovieModelDeclaration.IFunction<Dimension> {
  return { function: "asin", of };
}
