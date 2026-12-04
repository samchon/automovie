import type { AutoMovieVector3Tuple, IAutoMovieHumanTrunkColumn, IAutoMovieHumanTrunkSection } from "@automovie/interface";

import { taut } from "./taut";
import { point } from "./point";

export function acrossBack(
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
    if (z < s.width) points.push(point(s, [], z, "back"));
  }
  return 2 * taut(cervicale, shoulder, [-1, 0, 0], points);
}
