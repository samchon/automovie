import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { WornAmount } from "./WornAmount";

/**
 * Multiply a length by a plain factor, such as a half or a mirroring sign.
 *
 * @param factor Plain factor.
 * @param value Length.
 * @returns The product.
 */
export function wornScale<Dimension extends string>(
  factor: number,
  value: WornAmount<Dimension>,
): IAutoMovieModelDeclaration.IArithmetic<Dimension> {
  return { operator: "*", left: factor, right: value };
}
