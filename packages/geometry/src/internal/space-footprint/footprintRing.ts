import type {
  IAutoMovieFootprintRing,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { footprintDoubleArea } from "./footprintDoubleArea";

export function footprintRing(
  points: readonly IAutoMovieVector3[],
): IAutoMovieFootprintRing {
  const plan: IAutoMovieVector2[] = points.map(
    (point: IAutoMovieVector3): IAutoMovieVector2 => ({
      x: point.x,
      y: point.z,
    }),
  );
  // Not `AutoMovieGeometryPlanarArea`: that sum is translated to the first
  // corner and rounds differently. The exact zero and sign of this untranslated
  // shoelace decide whether a ring covers anything and which way it winds, so
  // a near-degenerate ring would change coverage.
  const doubleArea: number = footprintDoubleArea(plan, "y");
  return { points, plan, doubleArea };
}
