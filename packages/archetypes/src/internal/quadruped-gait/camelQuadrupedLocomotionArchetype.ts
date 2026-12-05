import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";
import { CAMEL_GAIT_TABLE } from "./CAMEL_GAIT_TABLE";
import type { AutoMovieArchetypeQuadrupedLocomotion } from "../../animals/AutoMovieArchetypeQuadrupedLocomotion";

import { admitQuadrupedLocomotionArchetype } from "./admitQuadrupedLocomotionArchetype";
import { authoredQuadrupedLocomotion } from "./authoredQuadrupedLocomotion";

/** Adds authored running-pace clocks above the measured camel walk. */
export function camelQuadrupedLocomotionArchetype(
  params: AutoMovieArchetypeQuadrupedLocomotion.ICamel,
): AutoMovieArchetypeQuadrupedGait.ITable {
  return admitQuadrupedLocomotionArchetype({
    ...CAMEL_GAIT_TABLE,
    order: ["walk", "pace"],
    gaits: {
      walk: CAMEL_GAIT_TABLE.gaits.walk!,
      pace: authoredQuadrupedLocomotion(params.pace, PACE, CAMEL_GAIT_TABLE.gaits.walk!, "pace"),
    },
  });
}

/**
   * Coincident lateral pairs, explicitly constructed for running pace.
   */
const PACE: Readonly<Record<AutoMovieArchetypeQuadrupedBody.Limb, number>> = {
  leftFore: 0,
  rightFore: 0.5,
  leftHind: 0,
  rightHind: 0.5,
};
