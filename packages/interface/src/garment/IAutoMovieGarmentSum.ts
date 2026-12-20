import type { IAutoMovieGarmentDeclaration } from "./IAutoMovieGarmentDeclaration";

/** Sum compatible figures in declaration order. */
export interface IAutoMovieGarmentSum {
  readonly type: "sum";
  /**
   * Literal amounts and earlier figures.
   *
   * @minItems 1
   */
  readonly values: readonly IAutoMovieGarmentDeclaration.Formula[];
}
