import type {
  IAutoMovieGarmentPanel,
  IAutoMovieVector2,
} from "@automovie/interface";

import { mirrorGarmentPoint } from "./mirrorGarmentPoint";

/**
 * The panel's image in the chart's `Y` axis, again counterclockwise.
 *
 * GarmentCode d449629979, `pygarment/garmentcode/panel.py`, `Panel.mirror`
 * 209-236: reflect every edge and reverse the loop to keep its orientation.
 */
export function mirrorGarmentPanel(
  panel: IAutoMovieGarmentPanel,
): IAutoMovieGarmentPanel {
  const point: (p: IAutoMovieVector2) => IAutoMovieVector2 = mirrorGarmentPoint;
  return {
    ...panel,
    grain: point(panel.grain),
    edges: panel.edges.map((edge) => ({
      ...edge,
      points: edge.points.map(point).reverse(),
      ...(edge.notches && {
        notches: edge.notches.map(({ id, at }) => ({ id, at: 1 - at })).reverse(),
      }),
    })).reverse(),
    ...(panel.darts && {
      darts: panel.darts.map((dart) => ({
        ...dart,
        from: 1 - dart.to,
        to: 1 - dart.from,
        apex: point(dart.apex),
      })),
    }),
  };
}
