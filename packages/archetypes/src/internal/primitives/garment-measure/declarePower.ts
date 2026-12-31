import type {
  IAutoMovieGarmentArithmetic,
  IAutoMovieGarmentDeclaration,
} from "@automovie/interface";

/** Raise the left figure to a dimensionless exponent on the right. */
export function declarePower(
  left: IAutoMovieGarmentDeclaration.Formula,
  right: IAutoMovieGarmentDeclaration.Formula,
): IAutoMovieGarmentArithmetic {
  return { type: "power", left, right };
}
