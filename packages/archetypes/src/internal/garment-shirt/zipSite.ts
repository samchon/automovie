import type { IAutoMovieGarmentSite } from "@automovie/interface";

/**
 * Where fingers take the slider of an open zipper: the left front edge between
 * the lowest tooth and the hem.
 *
 * @param stations Heights of the teeth above the hem. Without one there is no
 *   zipper, which `zipLimit` reports.
 */
export function zipSite(
  id: string,
  stations: readonly number[],
): readonly IAutoMovieGarmentSite[] {
  return stations.slice(0, 1).map((y) => ({
    type: "ledge",
    id,
    at: {
      type: "line",
      piece: "left.placket",
      points: [
        { x: 0, y },
        { x: 0, y: 0 },
      ],
    },
  }));
}
