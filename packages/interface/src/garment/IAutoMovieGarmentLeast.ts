import type { IAutoMovieGarmentDeclaration } from "./IAutoMovieGarmentDeclaration";

/** Select the least compatible figure. */
export interface IAutoMovieGarmentLeast {
  readonly type: "least";
  /**
   * Literal amounts and earlier figures.
   *
   * @minItems 1
   */
  readonly values: readonly IAutoMovieGarmentDeclaration.Formula[];
}
