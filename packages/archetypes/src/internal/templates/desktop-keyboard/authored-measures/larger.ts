import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { AutoMovieArchetypeMeasure } from "../../../../primitives/assembly/AutoMovieArchetypeMeasure";

/**
 * The larger of two authored measurements of the same unit.
 *
 * @param left The first measurement.
 * @param right The second measurement.
 * @returns The declared choice, which the compiler makes.
 */
export function larger<D extends string = never>(
  left: IAutoMovieModelDeclaration.IBind<number, D>,
  right: IAutoMovieModelDeclaration.IBind<number, D>,
): IAutoMovieModelDeclaration.IArithmetic<D> {
  return AutoMovieArchetypeMeasure.greatest<D>([left, right]);
}
