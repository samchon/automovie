import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentLeast,
} from "@automovie/interface";

/** Select the least compatible figure in written order. */
export function declareLeast(values: readonly IAutoMovieGarmentDeclaration.Formula[]): IAutoMovieGarmentLeast {
  return { type: "least", values };
}
