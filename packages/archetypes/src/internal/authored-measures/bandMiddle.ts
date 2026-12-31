import type { IAutoMovieModelBand, IAutoMovieModelDeclaration } from "@automovie/interface";

import { scaled } from "./scaled";
import { sum } from "./sum";

/**
 * The size that a part takes from a published band where its author states none.
 *
 * It is what a draw without a seed takes. An author who wants another size of the band draws
 * it on the use of the part.
 *
 * @param band The published band.
 * @returns The middle of the band in its own unit.
 */
export function bandMiddle({
  minimum,
  maximum,
}: IAutoMovieModelBand<IAutoMovieModelDeclaration.IExpression<never>>): IAutoMovieModelDeclaration.IArithmetic<never> {
  return scaled<never>(0.5, sum<never>(minimum, maximum));
}
