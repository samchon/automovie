import type { IAutoMovieVector2 } from "@automovie/interface";

import { measurePlanarArea } from "../planar-area/measurePlanarArea";

/** A ring of a wall's face against the clock, mirrored across `mirror` where the face is read from behind; `null` without an area. */
export function faceRing(
  ring: readonly IAutoMovieVector2[],
  mirror?: number,
): IAutoMovieVector2[] | null {
  const row: IAutoMovieVector2[] = ring.map(({ x, y }) => ({
    x: mirror === undefined ? x : mirror - x,
    y,
  }));
  const area: number = measurePlanarArea(row);
  if (!area) return null;
  return area < 0 ? row.reverse() : row;
}
