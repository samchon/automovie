import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";

import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";

/** Looks up one gait's table. */
export function ofQuadrupedGaitArchetype(species: AutoMovieArchetypeQuadrupedGait.ClockSource, gait: AutoMovieArchetypeQuadrupedGait.Gait): AutoMovieArchetypeQuadrupedGait.IGait {
  const found: AutoMovieArchetypeQuadrupedGait.IGait | undefined = species.table.gaits[gait];
  if (found === undefined)
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype: species.archetype,
      axis: "gait",
      value: gait,
      feasible: { kind: "alternatives", values: [...species.table.order] },
      reason: `a ${species.archetype} has no declared ${gait}`,
      fix: "name one of its gaits",
    });
  return found;
}
