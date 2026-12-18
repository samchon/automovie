import type { IAutoMovieModelAnchor } from "@automovie/interface";

/** A place in a carrier's own frame, metres, its front toward `+Z`. */
export function placeCart(
  x: number,
  y: number,
  z: number,
): IAutoMovieModelAnchor {
  return { part: null, offset: { x, y, z } };
}
