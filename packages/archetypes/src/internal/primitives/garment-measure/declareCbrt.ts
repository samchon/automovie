import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentFunction,
} from "@automovie/interface";

/** Read the cube root with unit exponents divided by three. */
export function declareCbrt(of: IAutoMovieGarmentDeclaration.Formula): IAutoMovieGarmentFunction {
  return { type: "cbrt", of };
}
