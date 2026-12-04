import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";

import { QuadrupedLeadPlan } from "./QuadrupedLeadPlan";

import { AutoMovieArchetypeQuadrupedLead } from "../../animals/AutoMovieArchetypeQuadrupedLead";

export function layQuadrupedLeadArchetype<Id extends string, Dimension extends string>(
  builder: AutoMovieArchetypeBuilder<Id, Dimension>,
  rig: AutoMovieArchetypeQuadrupedBody.IRig,
  id: Id,
  tack: AutoMovieArchetypeQuadrupedLead.IParams,
  archetype: string,
): void {
  new QuadrupedLeadPlan(rig, tack, archetype).emit(builder, id);
}
