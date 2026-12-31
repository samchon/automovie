import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** Take the second measurement from the first without evaluating them. */
export function declareMeasureDifference<Dimension extends string>(
  from: IAutoMovieModelDeclaration.IExpression<Dimension>,
  away: IAutoMovieModelDeclaration.IExpression<Dimension>,
): IAutoMovieModelDeclaration.IArithmetic<Dimension> {
  return { operator: "-", left: from, right: away };
}
