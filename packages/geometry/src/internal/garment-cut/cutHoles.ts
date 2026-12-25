import type {
  IAutoMovieGarmentPanel,
  IAutoMovieVector2,
} from "@automovie/interface";

import { cutMouth } from "./cutMouth";

/** The closed ring of cloth that each dart of a panel takes away. */
export function cutHoles(panel: IAutoMovieGarmentPanel): IAutoMovieVector2[][] {
  return [
    ...(panel.darts ?? []).map((dart) => cutMouth(panel, dart)),
    ...(panel.innerDarts ?? []).map(({ legs: [a, b] }) => [...a.points, ...b.points.slice(1, -1).reverse()]),
  ];
}
