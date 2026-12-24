import type {
  IAutoMovieGarmentPanel,
  IAutoMovieVector2,
} from "@automovie/interface";

import { cutNearest } from "./cutNearest";

/**
 * Find the nearest place of a stitch loop that a drawn point stands for, or
 * nothing where the point lies clear of every run.
 *
 * A point on a curved run lies off the lines that sample it by at most the run's
 * own sag, and a point on a straight run only by rounding.
 */
export function cutTouch(
  panel: Pick<IAutoMovieGarmentPanel, "edges">, point: IAutoMovieVector2, near: number,
): ReturnType<typeof cutNearest> | null {
  let nearest: ReturnType<typeof cutNearest> | null = null;
  for (const edge of panel.edges) {
    const found = cutNearest({ edges: [edge] }, point, near);
    if (
      found.gap <= (edge.sag ??
      0) + 2 * near &&
      (!nearest ||
      found.gap < nearest.gap)
    )
      nearest = found;
  }
  return nearest;
}
