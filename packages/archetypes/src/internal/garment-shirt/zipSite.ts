import type { IAutoMovieGarmentSite } from "@automovie/interface";

/**
 * Where fingers take the slider of a zipper: below the lowest tooth when open, climbing
 * to each tooth `placket.<i>` as it shuts and then to `top` where the zipper continues
 * past its highest station (such as to the neck of a hoodie).
 *
 * @param stations Heights of the teeth above the hem. Without one there is no
 *   zipper, which `zipLimit` reports.
 */
export function zipSite(
  id: string,
  stations: readonly number[],
  top?: IAutoMovieGarmentSite.IStop,
): readonly IAutoMovieGarmentSite[] {
  return stations.slice(0, 1).map((first) => ({
    type: "ledge",
    id,
    at: {
      type: "line",
      piece: "left.placket",
      points: [
        { x: 0, y: first },
        { x: 0, y: 0 },
      ],
    },
    stops: [
      ...stations.map((y, i): IAutoMovieGarmentSite.IStop => {
        const below: number = stations[i - 1] ?? 0;
        const step: number = Math.min(REACH, (y - below) / 2);
        return {
          closure: `placket.${i}`,
          at: {
            type: "line",
            piece: "left.placket",
            points: [
              { x: 0, y },
              { x: 0, y: y - step },
            ],
          },
        };
      }),
      ...(top ? [top] : []),
    ],
  }));
}

/** Metres of the stop line below each tooth. Only its middle and its direction count. */
const REACH: number = 0.001;
