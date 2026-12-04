import type { AutoMovieVector3Tuple, IAutoMovieHumanTrunkColumn } from "@automovie/interface";

import { taut } from "./taut";

export function backNeckToWaist(
  column: IAutoMovieHumanTrunkColumn.IColumn,
  waist: number,
  cervicale: AutoMovieVector3Tuple,
): number {
  const points: AutoMovieVector3Tuple[] = [];
  for (let y: number = waist; y < cervicale[1]; y += 2)
    points.push([column.at(y).back, y, 0]);
  const low: AutoMovieVector3Tuple = [column.at(waist).back, waist, 0];
  return taut(cervicale, low, [-1, 0, 0], points);
}
