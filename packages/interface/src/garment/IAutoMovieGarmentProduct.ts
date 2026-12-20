import type { IAutoMovieGarmentDeclaration } from "./IAutoMovieGarmentDeclaration";

/** Scale a figure by the given factors. */
export interface IAutoMovieGarmentProduct {
  readonly type: "product";
  /**
   * Literal amounts and earlier figures.
   *
   * @minItems 1
   */
  readonly values: readonly IAutoMovieGarmentDeclaration.Formula[];
}
