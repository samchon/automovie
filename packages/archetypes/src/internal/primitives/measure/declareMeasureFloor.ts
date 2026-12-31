import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** Take the floor without evaluating the operand. */
export function declareMeasureFloor<Dimension extends string>(
  of: IAutoMovieModelDeclaration.IExpression<Dimension>,
): IAutoMovieModelDeclaration.IFunction<Dimension> {
  return { function: "floor", of };
}
