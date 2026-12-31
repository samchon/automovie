import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** Compare two expressions without evaluating them. */
export function declareMeasureGt<Dimension extends string>(
  left: IAutoMovieModelDeclaration.IExpression<Dimension>,
  right: IAutoMovieModelDeclaration.IExpression<Dimension>,
): IAutoMovieModelDeclaration.IArithmetic<Dimension> {
  return { operator: ">", left, right };
}
