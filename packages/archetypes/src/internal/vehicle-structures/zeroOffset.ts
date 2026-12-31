import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** Enable a mirror when the bound offset of its two sides is zero in either direction. */
export function zeroOffset<D extends string>(
  offset: IAutoMovieModelDeclaration.IBind<number, D>,
): IAutoMovieModelDeclaration.IArithmetic<D> {
  return {
    operator: "-",
    left: 1,
    right: {
      operator: "max",
      left: { operator: ">", left: offset, right: 0 },
      right: { operator: ">", left: 0, right: offset },
    },
  };
}
