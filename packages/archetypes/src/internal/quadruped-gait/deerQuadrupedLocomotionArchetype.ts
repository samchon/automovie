import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";
import type { AutoMovieArchetypeQuadrupedLocomotion } from "../../animals/AutoMovieArchetypeQuadrupedLocomotion";
import { DEER_GAIT_TABLE } from "./DEER_GAIT_TABLE";
import { DEER_ROTARY_PHASES } from "./DEER_ROTARY_PHASES";
import { DEER_TROT_PHASES } from "./DEER_TROT_PHASES";
import { admitQuadrupedLocomotionArchetype } from "./admitQuadrupedLocomotionArchetype";
import { authoredQuadrupedLocomotion } from "./authoredQuadrupedLocomotion";

/** Adds an authored diagonal trot, rotary gallop or both above the sika walk. */
export function deerQuadrupedLocomotionArchetype(
  params: AutoMovieArchetypeQuadrupedLocomotion.IDeer,
): AutoMovieArchetypeQuadrupedGait.ITable {
  const walk: AutoMovieArchetypeQuadrupedGait.IGait = DEER_GAIT_TABLE.gaits.walk!;
  const order: AutoMovieArchetypeQuadrupedGait.Gait[] = ["walk"];
  const gaits: Partial<
    Record<
      AutoMovieArchetypeQuadrupedGait.Gait,
      AutoMovieArchetypeQuadrupedGait.IGait
    >
  > = { walk };
  if (params.trot !== undefined) {
    order.push("trot");
    gaits.trot = authoredQuadrupedLocomotion(params.trot, DEER_TROT_PHASES, walk, "trot");
  }
  if (params.gallop !== undefined) {
    order.push("gallop");
    gaits.gallop = authoredQuadrupedLocomotion(params.gallop, DEER_ROTARY_PHASES, walk, "gallop");
  }
  return admitQuadrupedLocomotionArchetype({
    ...DEER_GAIT_TABLE,
    order,
    gaits,
  });
}
