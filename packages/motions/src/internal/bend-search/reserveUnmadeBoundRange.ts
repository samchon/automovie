import type { IAutoMovieAngleRange } from "@automovie/interface";

import { HUMAN_BEND_STRAIN_RESERVE } from "../bend-strain/HUMAN_BEND_STRAIN_RESERVE";
import type { IReserve } from "./IReserve";

/**
 * A range's reserved interval, or null for no range.
 */
export function reserveUnmadeBoundRange(
  range: IAutoMovieAngleRange | null | undefined,
): IReserve | null {
  if (range === null || range === undefined) return null;
  const reserve: number =
    HUMAN_BEND_STRAIN_RESERVE * (range.max - range.min);
  return { lo: range.min + reserve, hi: range.max - reserve };
}
