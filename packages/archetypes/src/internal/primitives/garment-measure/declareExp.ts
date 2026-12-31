import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentFunction,
} from "@automovie/interface";

/** Read the exponential of a plain number. */
export function declareExp(of: IAutoMovieGarmentDeclaration.Formula): IAutoMovieGarmentFunction {
  return { type: "exp", of };
}
