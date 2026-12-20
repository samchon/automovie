import type { IAutoMovieGarmentDeclaration } from "./IAutoMovieGarmentDeclaration";

/** Select the greatest compatible figure. */
export interface IAutoMovieGarmentMost {
  readonly type: "most";
  /**
   * Literal amounts and earlier figures.
   *
   * @minItems 1
   */
  readonly values: readonly IAutoMovieGarmentDeclaration.Formula[];
}
