import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** Name a ranked selection without evaluating its keys, values or rank. */
export function declareMeasureOrdered<Dimension extends string>(
  input: Omit<IAutoMovieModelDeclaration.IOrdered<Dimension>, "function">,
): IAutoMovieModelDeclaration.IOrdered<Dimension> {
  return { function: "ordered", ...input };
}
