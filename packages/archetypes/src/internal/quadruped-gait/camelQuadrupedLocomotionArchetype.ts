import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";
import type { AutoMovieArchetypeQuadrupedLocomotion } from "../../animals/AutoMovieArchetypeQuadrupedLocomotion";
import { CAMEL_GAIT_TABLE } from "./CAMEL_GAIT_TABLE";
import { CAMEL_PACE_PHASES } from "./CAMEL_PACE_PHASES";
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
      pace: authoredQuadrupedLocomotion(
        params.pace,
        CAMEL_PACE_PHASES,
        CAMEL_GAIT_TABLE.gaits.walk!,
        "pace",
      ),
    },
  });
}
