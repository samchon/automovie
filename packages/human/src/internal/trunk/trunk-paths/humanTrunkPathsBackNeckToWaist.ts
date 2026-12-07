import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanTrunkColumn,
} from "@automovie/interface";

import { humanTrunkPathsTaut } from "./humanTrunkPathsTaut";

/**
 * ISO 8559-1 5.4.5, back neck point to waist: down the back's median skin
 * from cervicale to the waist level.
 */
export function humanTrunkPathsBackNeckToWaist(
  column: IAutoMovieHumanTrunkColumn.IColumn,
  waist: number,
  cervicale: AutoMovieVector3Tuple,
): number {
  const points: AutoMovieVector3Tuple[] = [];
  for (let y: number = waist; y < cervicale[1]; y += 2)
    points.push([column.at(y).back, y, 0]);
  const low: AutoMovieVector3Tuple = [column.at(waist).back, waist, 0];
  return humanTrunkPathsTaut(cervicale, low, [-1, 0, 0], points);
}
