import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentQuotient,
} from "@automovie/interface";

/** Divide the numerator by the denominator without evaluating either. */
export function declareQuotient(
  numerator: IAutoMovieGarmentDeclaration.Formula,
  denominator: IAutoMovieGarmentDeclaration.Formula,
): IAutoMovieGarmentQuotient {
  return { type: "quotient", numerator, denominator };
}
