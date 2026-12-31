import type { IAutoMoviePartLeaf } from "@automovie/interface";

/** Add the leaf discriminant to one declaration. */
export function declarePartLeaf(input: Omit<IAutoMoviePartLeaf, "type">): IAutoMoviePartLeaf {
  return { ...input, type: "leaf" };
}
