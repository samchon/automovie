import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";

import { QuadrupedLeadPlan } from "./QuadrupedLeadPlan";

import { AutoMovieArchetypeQuadrupedLead } from "../../animals/AutoMovieArchetypeQuadrupedLead";

/**
 * Fits an annular collar around the neutral neck and makes a straight lead
 * extending across `+X` from the collar's middle.
 */
export function layQuadrupedLeadArchetype<Id extends string, Dimension extends string>(
  builder: AutoMovieArchetypeBuilder<Id, Dimension>,
  rig: AutoMovieArchetypeQuadrupedBody.IRig,
  id: Id,
  tack: AutoMovieArchetypeQuadrupedLead.IParams,
  archetype: string,
): void {
  new QuadrupedLeadPlan(rig, tack, archetype).emit(builder, id);
}
