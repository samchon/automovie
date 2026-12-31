import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** Take the sine of an angle in degrees without evaluating it. */
export function declareMeasureSin<Dimension extends string>(
  of: IAutoMovieModelDeclaration.IExpression<Dimension>,
): IAutoMovieModelDeclaration.IFunction<Dimension> {
  return { function: "sin", of };
}
