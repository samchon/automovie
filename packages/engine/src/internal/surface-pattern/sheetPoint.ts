import type { IAutoMoviePatternPoint } from "@automovie/interface";

import type { ISheetPointTile } from "./ISheetPointTile";
import type { IUvRow } from "./IUvRow";

/*
 * Where a face point falls on a sheet turned by the grain, in turns.
 */
export function sheetPoint(
  point: IAutoMoviePatternPoint,
  origin: IAutoMoviePatternPoint,
  grain: number,
  tile: ISheetPointTile,
): IUvRow {
  const cosine: number = Math.cos(grain);
  const sine: number = Math.sin(grain);
  const alongU: number = point.u - origin.u;
  const alongV: number = point.v - origin.v;
  return {
    x: (cosine * alongU + sine * alongV) / tile.u,
    y: (-sine * alongU + cosine * alongV) / tile.v,
  };
}
