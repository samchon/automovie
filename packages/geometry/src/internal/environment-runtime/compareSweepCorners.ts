import type { IAutoMovieVector2 } from "@automovie/interface";

/** A swept edge joins the earlier corner at one station to the later corner at the next.
 * Order in section coordinates so a cyclic shift or reversal preserves the diagonal. */
export function compareSweepCorners(a: IAutoMovieVector2, b: IAutoMovieVector2): number {
  return a.y - b.y || a.x - b.x;
}
