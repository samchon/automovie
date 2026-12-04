import type { AutoMovieVector3Tuple, IAutoMovieHumanNeckSource } from "@automovie/interface";

import { even } from "./even";
import { odd } from "./odd";

export function point(
  row: IAutoMovieHumanNeckSource.IRow,
  phase: number,
): AutoMovieVector3Tuple {
  return [
    row.origin[0] + row.depth * even(row.ring.x, phase),
    row.origin[1] + row.scale * even(row.ring.y, phase),
    row.origin[2] + row.width * odd(row.ring.z, phase),
  ];
}
