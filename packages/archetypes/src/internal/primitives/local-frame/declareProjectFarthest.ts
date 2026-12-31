import type { IAutoMoviePartLeaf } from "@automovie/interface";

/** Place a frame at the farthest point in a direction. */
export function declareProjectFarthest(
  toward: IAutoMoviePartLeaf.IFarthest["toward"],
): IAutoMoviePartLeaf.IFarthest {
  return { type: "farthest", toward };
}
