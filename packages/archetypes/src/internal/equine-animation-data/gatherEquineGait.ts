import type { IAutoMovieGaitTable } from "@automovie/interface";

import type { AutoMovieArchetypeEquineGait } from "../../animals/equine/AutoMovieArchetypeEquineGait";
import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/domestic/AutoMovieArchetypeQuadrupedGait";
import { EQUINE_GAIT_BOB } from "./EQUINE_GAIT_BOB";
import { EQUINE_GAIT_FOLD } from "./EQUINE_GAIT_FOLD";
import { EQUINE_GAIT_LIFT } from "./EQUINE_GAIT_LIFT";
import { EQUINE_GAIT_NOD } from "./EQUINE_GAIT_NOD";
import { EQUINE_GAIT_PHASES } from "./EQUINE_GAIT_PHASES";
import { EQUINE_GAIT_ROWS } from "./EQUINE_GAIT_ROWS";

/**
 * One of the horse's gaits gathered from the measured tables: its rows,
 * phases, bob and nod range, the walk's fold and lift or the trot's for the
 * faster gaits, as the tables state, with its nod's timing and its change
 * rule.
 *
 * @param gait The gait.
 * @param nod When in the stride the head is nose-down, as `NOD` states.
 * @param change How it is changed into from the gait below, absent for the
 *   walk.
 * @returns The gait.
 */
export function gatherEquineGait(
  gait: AutoMovieArchetypeEquineGait.Gait,
  nod: IAutoMovieGaitTable.INod["timing"],
  change?: IAutoMovieGaitTable.IChange,
): AutoMovieArchetypeQuadrupedGait.IGait {
  const column: number = gait === "walk" ? 0 : 1;
  return {
    rows: EQUINE_GAIT_ROWS[gait],
    phases: EQUINE_GAIT_PHASES[gait],
    ...(change === undefined ? {} : { change }),
    bob: EQUINE_GAIT_BOB[gait],
    nod: { range: EQUINE_GAIT_NOD[gait], timing: nod },
    fold: {
      fore: EQUINE_GAIT_FOLD.fore[column]!,
      hind: EQUINE_GAIT_FOLD.hind[column]!,
    },
    lift: {
      fore: EQUINE_GAIT_LIFT.fore[column]!,
      hind: EQUINE_GAIT_LIFT.hind[column]!,
    },
  };
}
