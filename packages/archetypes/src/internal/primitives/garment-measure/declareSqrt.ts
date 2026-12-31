import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentFunction,
} from "@automovie/interface";

/** Read the square root with unit exponents divided by two. */
export function declareSqrt(of: IAutoMovieGarmentDeclaration.Formula): IAutoMovieGarmentFunction {
  return { type: "sqrt", of };
}
