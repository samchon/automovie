import type { IAutoMovieHumanTrunkSolution } from "@automovie/interface";

import { humanTrunkInguinalFoldSoftness } from "../trunk-inguinal-fold/humanTrunkInguinalFoldSoftness";
import { HUMAN_TRUNK_ROWS_MAX_GAP } from "../trunk-rows/HUMAN_TRUNK_ROWS_MAX_GAP";

/**
 * Interim accessor: every fold's radius, the old crotch fold's softness
 * (`AutoMovieHumanTrunkInguinalFold.softness`): 1.25 times the larger of
 * sampling pitch and MAX_GAP. This is operational join softness, not a
 * measured fat thickness or an anatomical rolling radius. A source-owned
 * attachment chord and angle would define a geometric fillet separately.
 *
 * @param solution The old trunk's solve.
 * @returns The radius, calibration mm.
 */
export function humanTrunkInterimFoldRadius(
  solution: IAutoMovieHumanTrunkSolution,
): number {
  return humanTrunkInguinalFoldSoftness(
    solution.pitch,
    HUMAN_TRUNK_ROWS_MAX_GAP,
  );
}
