import type { IAutoMovieGarmentCut, IAutoMovieGarmentFold } from "@automovie/interface";

import type { ICutChart } from "./ICutChart";
import { cutCoordinates } from "./cutCoordinates";
import { cutLine } from "./cutLine";

/**
 * Draw a fold on its final panel. A mirrored piece keeps its outer side, so the
 * angle keeps its sign.
 */
export function cutFold(
  { id, piece, points, degrees }: IAutoMovieGarmentFold,
  mirrored: (piece: string) => boolean,
  charts: ReadonlyMap<string, ICutChart>,
  values: ReadonlyMap<string, number>,
): IAutoMovieGarmentCut.IFold {
  const chart: ICutChart | undefined = charts.get(piece);
  if (!chart) throw new RangeError(`Fold ${id} names the unknown piece ${piece}`);
  const angle: number = cutCoordinates(values, chart.landmarks).read(degrees);
  if (angle === 0 || Math.abs(angle) > 180)
    throw new RangeError(`Fold ${id} needs an angle from -180 to 180 degrees other than zero`);
  return { id, panel: piece, points: cutLine(`Fold ${id}`, points, chart, mirrored(piece), values), degrees: angle };
}
