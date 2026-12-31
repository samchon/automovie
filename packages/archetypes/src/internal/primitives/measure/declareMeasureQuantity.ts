import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** Name one dimension of the local draw without resolving it. */
export function declareMeasureQuantity<Dimension extends string>(
  dimension: Dimension,
): IAutoMovieModelDeclaration.IQuantity<Dimension> {
  return { dimension };
}
