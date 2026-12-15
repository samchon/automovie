import type { IAutoMovieGaitTable } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/domestic/AutoMovieArchetypeQuadrupedGait";
import { EQUINE_GAIT_TABLE } from "./EQUINE_GAIT_TABLE";

/**
 * A lateral-sequence stepping gait with the walk's carriage, from its lateral
 * advanced placement.
 */
export function gaitEquineGaitedProfile(
  lateral: number,
  rows: readonly IAutoMovieGaitTable.IRow[],
): AutoMovieArchetypeQuadrupedGait.IGait {
  const phases: Readonly<
    Record<AutoMovieArchetypeQuadrupedBody.Limb, number>
  > = {
    leftFore: 0,
    rightFore: 0.5,
    leftHind: 1 - lateral,
    rightHind: 0.5 - lateral,
  };
  return { ...EQUINE_GAIT_TABLE.gaits.walk!, phases, rows };
}
