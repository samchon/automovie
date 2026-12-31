import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentProduct,
} from "@automovie/interface";

/** Multiply figures in written order. */
export function declareProduct(values: readonly IAutoMovieGarmentDeclaration.Formula[]): IAutoMovieGarmentProduct {
  return { type: "product", values };
}
