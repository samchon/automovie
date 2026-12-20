import type { IAutoMovieVector3 } from "@automovie/interface";

import { CONSTRUCTION_VIEWS_SCALE } from "./CONSTRUCTION_VIEWS_SCALE";

export function pointConstructionViews(
  p: IAutoMovieVector3,
): [number, number, number] {
  return [
    p.x * CONSTRUCTION_VIEWS_SCALE,
    p.y * CONSTRUCTION_VIEWS_SCALE,
    p.z * CONSTRUCTION_VIEWS_SCALE,
  ];
}
