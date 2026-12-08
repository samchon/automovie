import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanTrunkColumn,
  IAutoMovieHumanTrunkSection,
} from "@automovie/interface";

import { humanTrunkPathsPoint } from "./humanTrunkPathsPoint";
import { humanTrunkPathsTaut } from "./humanTrunkPathsTaut";

/**
 * ISO 8559-1 5.4.3, across back shoulder width: shoulder point through the
 * back neck point to shoulder point, taut over the back in their plane.
 */
export function humanTrunkPathsAcrossBack(
  column: IAutoMovieHumanTrunkColumn.IColumn,
  shoulder: AutoMovieVector3Tuple,
  cervicale: AutoMovieVector3Tuple,
): number {
  const points: AutoMovieVector3Tuple[] = [];
  const count: number = 20;
  for (let i: number = 1; i < count; i++) {
    const f: number = i / count;
    const y: number = cervicale[1] + f * (shoulder[1] - cervicale[1]);
    const z: number = f * shoulder[2];
    const s: IAutoMovieHumanTrunkSection = column.at(y);
    if (z < s.width) points.push(humanTrunkPathsPoint(s, [], z, "back"));
  }
  return 2 * humanTrunkPathsTaut(cervicale, shoulder, [-1, 0, 0], points);
}
