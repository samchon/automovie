import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanNeckSource,
} from "@automovie/interface";

import { humanNeckSourceEven } from "./humanNeckSourceEven";
import { humanNeckSourceOdd } from "./humanNeckSourceOdd";

/**
 * Evaluate the original harmonic authoring row, before any interpolation.
 */
export function humanNeckSourcePoint(
  row: IAutoMovieHumanNeckSource.IRow,
  phase: number,
): AutoMovieVector3Tuple {
  return [
    row.origin[0] + row.depth * humanNeckSourceEven(row.ring.x, phase),
    row.origin[1] + row.scale * humanNeckSourceEven(row.ring.y, phase),
    row.origin[2] + row.width * humanNeckSourceOdd(row.ring.z, phase),
  ];
}
