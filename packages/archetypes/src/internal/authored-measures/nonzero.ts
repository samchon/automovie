import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** A condition over a signed expression that distinguishes zero from either sign. */
export function nonzero<D extends string = never>(
  value: IAutoMovieModelDeclaration.IExpression<D>,
): IAutoMovieModelDeclaration.IArithmetic<D> {
  return {
    operator: "max",
    left: { operator: ">", left: value, right: 0 },
    right: { operator: ">", left: 0, right: value },
  };
}
