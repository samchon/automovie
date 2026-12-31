import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/**
 * The sum of two authored measurements of the same unit.
 *
 * @param left The first measurement.
 * @param right The second measurement.
 * @returns The declared sum.
 */
export function sum<D extends string>(
  left: IAutoMovieModelDeclaration.IBind<number, D>,
  right: IAutoMovieModelDeclaration.IBind<number, D>,
): IAutoMovieModelDeclaration.IArithmetic<D> {
  return { operator: "+", left, right };
}
