import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentFunction,
} from "@automovie/interface";

/** Read the inverse cosine of a ratio in degrees. */
export function declareAcos(of: IAutoMovieGarmentDeclaration.Formula): IAutoMovieGarmentFunction {
  return { type: "acos", of };
}
