import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/**
 * One authored measurement less another of the same unit.
 *
 * @param left The measurement taken from.
 * @param right The measurement taken away.
 * @returns The declared difference.
 */
export function difference<D extends string>(
  left: IAutoMovieModelDeclaration.IBind<number, D>,
  right: IAutoMovieModelDeclaration.IBind<number, D>,
): IAutoMovieModelDeclaration.IArithmetic<D> {
  return { operator: "-", left, right };
}
