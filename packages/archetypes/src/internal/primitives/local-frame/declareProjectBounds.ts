import type { IAutoMoviePartLeaf } from "@automovie/interface";

/** Place a frame at chosen sides of the leaf bounds. */
export function declareProjectBounds(
  align: IAutoMoviePartLeaf.IBounds["align"],
): IAutoMoviePartLeaf.IBounds {
  return { type: "bounds", align };
}
