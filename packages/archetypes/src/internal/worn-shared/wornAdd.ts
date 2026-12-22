import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { WornAmount } from "./WornAmount";

/**
 * Add two lengths of the same thing.
 *
 * @param left First length.
 * @param right Second length.
 * @returns Their sum.
 */
export function wornAdd<Dimension extends string>(
  left: WornAmount<Dimension>,
  right: WornAmount<Dimension>,
): IAutoMovieModelDeclaration.IArithmetic<Dimension> {
  return { operator: "+", left, right };
}
