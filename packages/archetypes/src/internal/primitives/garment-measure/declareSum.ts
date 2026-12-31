import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentSum,
} from "@automovie/interface";

/** Sum compatible figures in written order. */
export function declareSum(values: readonly IAutoMovieGarmentDeclaration.Formula[]): IAutoMovieGarmentSum {
  return { type: "sum", values };
}
