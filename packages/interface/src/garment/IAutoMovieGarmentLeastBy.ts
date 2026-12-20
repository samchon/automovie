import type { IAutoMovieGarmentDeclaration } from "./IAutoMovieGarmentDeclaration";

/** Select a value by its least key. Refuse a tie with conflicting values. */
export interface IAutoMovieGarmentLeastBy {
  readonly type: "leastBy";
  /**
   * Keep each key with its value in source order.
   *
   * @minItems 1
   */
  readonly values: readonly IAutoMovieGarmentLeastBy.ICandidate[];
}

export namespace IAutoMovieGarmentLeastBy {
  export interface ICandidate {
    readonly by: IAutoMovieGarmentDeclaration.Formula;
    readonly value: IAutoMovieGarmentDeclaration.Formula;
  }
}
