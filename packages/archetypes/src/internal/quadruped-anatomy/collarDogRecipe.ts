import type { AutoMovieArchetypeDog } from "../../animals/AutoMovieArchetypeDog";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { layQuadrupedLeadArchetype } from "../quadruped-placement/layQuadrupedLeadArchetype";

/** Lay the collar and lead on the dog's admitted rest rig. */
export function collarDogRecipe(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeDog.Affordance,
    AutoMovieArchetypeQuadrupedBody.Dimension
  >,
  rig: AutoMovieArchetypeQuadrupedBody.IRig,
  tack: AutoMovieArchetypeDog.ICollar,
): void {
  layQuadrupedLeadArchetype(builder, rig, "lead", tack, "dog");
}
