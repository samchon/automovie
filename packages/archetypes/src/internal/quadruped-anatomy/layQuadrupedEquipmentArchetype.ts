import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";

import { AutoMovieArchetypeQuadrupedEquipment } from "../../animals/AutoMovieArchetypeQuadrupedEquipment";

/** Add admitted yoke/pack geometry and their three possible real hook sites. */
export function layQuadrupedEquipmentArchetype(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeQuadrupedEquipment.Affordance,
    AutoMovieArchetypeQuadrupedBody.Dimension
  >,
  rig: AutoMovieArchetypeQuadrupedBody.IRig,
  params: AutoMovieArchetypeQuadrupedEquipment.IParams,
  archetype: string,
  spheres: readonly AutoMovieArchetypeQuadrupedEquipment.ISphere[] = [],
): void {
  AutoMovieArchetypeQuadrupedEquipment.prepare(rig, params, archetype, spheres).emit(builder);
}
