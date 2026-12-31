import type {
  IAutoMovieGarmentArithmetic,
  IAutoMovieGarmentDeclaration,
} from "@automovie/interface";

/** Subtract the right figure from the left in their common unit. */
export function declareDifference(
  left: IAutoMovieGarmentDeclaration.Formula,
  right: IAutoMovieGarmentDeclaration.Formula,
): IAutoMovieGarmentArithmetic {
  return { type: "difference", left, right };
}
