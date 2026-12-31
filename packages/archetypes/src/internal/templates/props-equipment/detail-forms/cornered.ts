import type { IAutoMovieModelDrawingFinish } from "@automovie/interface";

/** Corner radii as shares of the section's half sides, before the edge is scaled. */
export function cornered(u: number, v: number = u): IAutoMovieModelDrawingFinish.IRectangle {
  return { type: "rectangle", round: [u, v] };
}
