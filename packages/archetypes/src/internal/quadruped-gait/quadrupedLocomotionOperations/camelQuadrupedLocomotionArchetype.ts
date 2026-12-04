import type { AutoMovieArchetypeQuadrupedBody } from "../../../animals/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedGait } from "../../../animals/AutoMovieArchetypeQuadrupedGait";
import { TABLE } from "../CamelGait";
import type { AutoMovieArchetypeQuadrupedLocomotion } from "../../../animals/AutoMovieArchetypeQuadrupedLocomotion";

import { admitQuadrupedLocomotionArchetype } from "./admitQuadrupedLocomotionArchetype";
import { authored } from "./authored";

/** Adds authored running-pace clocks above the measured camel walk. */
export function camelQuadrupedLocomotionArchetype(
  params: AutoMovieArchetypeQuadrupedLocomotion.ICamel,
): AutoMovieArchetypeQuadrupedGait.ITable {
  return admitQuadrupedLocomotionArchetype({
    ...TABLE,
    order: ["walk", "pace"],
    gaits: {
      walk: TABLE.gaits.walk!,
      pace: authored(params.pace, PACE, TABLE.gaits.walk!, "pace"),
    },
  });
}

/*
   * Coincident lateral pairs, explicitly constructed for running pace.
   */
const PACE: Readonly<Record<AutoMovieArchetypeQuadrupedBody.Limb, number>> = {
  leftFore: 0,
  rightFore: 0.5,
  leftHind: 0,
  rightHind: 0.5,
};
