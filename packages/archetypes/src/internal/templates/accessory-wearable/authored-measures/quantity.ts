import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/**
 * A reference to one dimension of the model's own draw.
 *
 * @param dimension The dimension's name.
 * @returns The declared reference.
 */
export function quantity<D extends string>(
  dimension: D,
): IAutoMovieModelDeclaration.IQuantity<D> {
  return { dimension };
}
