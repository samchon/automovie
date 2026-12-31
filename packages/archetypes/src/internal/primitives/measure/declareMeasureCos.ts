import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** Take the cosine of an angle in degrees without evaluating it. */
export function declareMeasureCos<Dimension extends string>(
  of: IAutoMovieModelDeclaration.IExpression<Dimension>,
): IAutoMovieModelDeclaration.IFunction<Dimension> {
  return { function: "cos", of };
}
