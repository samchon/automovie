import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentFunction,
} from "@automovie/interface";

/** Read the inverse sine of a ratio in degrees. */
export function declareAsin(of: IAutoMovieGarmentDeclaration.Formula): IAutoMovieGarmentFunction {
  return { type: "asin", of };
}
