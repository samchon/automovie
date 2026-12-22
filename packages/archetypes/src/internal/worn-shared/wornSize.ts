import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/**
 * Read one drawn dimension.
 *
 * @param dimension Name of the dimension.
 * @returns The quantity that reads it.
 */
export function wornSize<Dimension extends string>(
  dimension: Dimension,
): IAutoMovieModelDeclaration.IQuantity<Dimension> {
  return { dimension };
}
