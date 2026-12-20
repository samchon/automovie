import type { IAutoMovieGarmentDeclaration } from "./IAutoMovieGarmentDeclaration";

/** Resolve a pattern slope from an authored angle in degrees. */
export interface IAutoMovieGarmentTangent {
  readonly type: "tan";
  readonly degrees: IAutoMovieGarmentDeclaration.Formula;
}
