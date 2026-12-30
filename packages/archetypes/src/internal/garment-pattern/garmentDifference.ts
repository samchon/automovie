import type { IAutoMovieGarmentDeclaration as D } from "@automovie/interface";

/** Let the cut subtract each stated amount in order, including named measurements. */
export function garmentDifference(
  first: D.Formula,
  ...deductions: D.Formula[]
): D.Formula {
  return {
    type: "sum",
    values: [
      first,
      ...deductions.map((amount): D.Formula => ({ type: "product", values: [-1, amount] })),
    ],
  };
}
