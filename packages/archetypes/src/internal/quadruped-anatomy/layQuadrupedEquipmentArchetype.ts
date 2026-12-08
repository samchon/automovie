import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedEquipment } from "../../animals/AutoMovieArchetypeQuadrupedEquipment";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { prepareQuadrupedEquipmentArchetype } from "../quadruped-equipment/prepareQuadrupedEquipmentArchetype";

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
  prepareQuadrupedEquipmentArchetype(rig, params, archetype, spheres).emit(
    builder,
  );
}
