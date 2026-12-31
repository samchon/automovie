import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** Take the tangent of an angle in degrees without evaluating it. */
export function declareMeasureTan<Dimension extends string>(
  of: IAutoMovieModelDeclaration.IExpression<Dimension>,
): IAutoMovieModelDeclaration.IFunction<Dimension> {
  return { function: "tan", of };
}
