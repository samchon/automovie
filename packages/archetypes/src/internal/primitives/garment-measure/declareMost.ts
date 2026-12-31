import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentMost,
} from "@automovie/interface";

/** Select the greatest compatible figure in written order. */
export function declareMost(values: readonly IAutoMovieGarmentDeclaration.Formula[]): IAutoMovieGarmentMost {
  return { type: "most", values };
}
