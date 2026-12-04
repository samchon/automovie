import type { AutoMovieArchetypeQuadrupedBody } from "../../../animals/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedGait } from "../../../animals/AutoMovieArchetypeQuadrupedGait";
import { TABLE as DEER_GAIT_TABLE } from "../DeerGait";
import type { AutoMovieArchetypeQuadrupedLocomotion } from "../../../animals/AutoMovieArchetypeQuadrupedLocomotion";

import { refuse } from "./refuse";
import { authored } from "./authored";
import { admitQuadrupedLocomotionArchetype } from "./admitQuadrupedLocomotionArchetype";

/** Adds an authored diagonal trot, rotary gallop or both above the sika walk. */
export function deerQuadrupedLocomotionArchetype(params: AutoMovieArchetypeQuadrupedLocomotion.IDeer): AutoMovieArchetypeQuadrupedGait.ITable {
  if (params.trot === undefined && params.gallop === undefined)
    refuse("deer", params, "supply trot and/or rotary-gallop clocks");
  const order: AutoMovieArchetypeQuadrupedGait.Gait[] = ["walk"];
  const gaits: Partial<
    Record<
      AutoMovieArchetypeQuadrupedGait.Gait,
      AutoMovieArchetypeQuadrupedGait.IGait
    >
  > = {
    walk: DEER_GAIT_TABLE.gaits.walk!,
  };
  if (params.trot !== undefined) {
    order.push("trot");
    gaits.trot = authored(params.trot, TROT, gaits.walk!, "trot");
  }
  if (params.gallop !== undefined) {
    order.push("gallop");
    gaits.gallop = authored(params.gallop, ROTARY, gaits.walk!, "gallop");
  }
  return admitQuadrupedLocomotionArchetype({ ...DEER_GAIT_TABLE, order, gaits });
}

/*
   * Coincident diagonals; the other diagonal lands half a stride later.
   */
const TROT: Readonly<Record<AutoMovieArchetypeQuadrupedBody.Limb, number>> = {
  leftFore: 0,
  rightFore: 0.5,
  leftHind: 0.5,
  rightHind: 0,
};

/*
   * Constructed LH→RH→RF→LF rotary order: left fore leads, right hind leads.
   */
const ROTARY: Readonly<Record<AutoMovieArchetypeQuadrupedBody.Limb, number>> =
  {
    leftFore: 0,
    rightFore: 0.75,
    leftHind: 0.25,
    rightHind: 0.5,
  };
