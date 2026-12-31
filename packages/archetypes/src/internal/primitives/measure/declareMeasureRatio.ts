import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** Divide the part by the whole without evaluating them. */
export function declareMeasureRatio<Dimension extends string>(
  part: IAutoMovieModelDeclaration.IExpression<Dimension>,
  whole: IAutoMovieModelDeclaration.IExpression<Dimension>,
): IAutoMovieModelDeclaration.IArithmetic<Dimension> {
  return { operator: "/", left: part, right: whole };
}
