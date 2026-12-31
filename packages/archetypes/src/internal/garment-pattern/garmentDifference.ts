import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

/** Let the cut subtract each stated amount in order, including named measurements. */
export function garmentDifference(
  first: IAutoMovieGarmentDeclaration.Formula,
  ...deductions: IAutoMovieGarmentDeclaration.Formula[]
): IAutoMovieGarmentDeclaration.Formula {
  return {
    type: "sum",
    values: [
      first,
      ...deductions.map((amount): IAutoMovieGarmentDeclaration.Formula => ({ type: "product", values: [-1, amount] })),
    ],
  };
}
