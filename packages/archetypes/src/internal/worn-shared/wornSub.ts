import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { WornAmount } from "./WornAmount";

/**
 * Take one length from another.
 *
 * @param left Length taken from.
 * @param right Length taken.
 * @returns Their difference.
 */
export function wornSub<Dimension extends string>(
  left: WornAmount<Dimension>,
  right: WornAmount<Dimension>,
): IAutoMovieModelDeclaration.IArithmetic<Dimension> {
  return { operator: "-", left, right };
}
