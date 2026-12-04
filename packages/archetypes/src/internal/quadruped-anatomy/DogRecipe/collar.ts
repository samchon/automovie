import type { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeDog } from "../../../animals/AutoMovieArchetypeDog";
import type { AutoMovieArchetypeQuadrupedBody } from "../../../animals/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedLead } from "../../../animals/AutoMovieArchetypeQuadrupedLead";

/** Lay the collar and lead on the dog's admitted rest rig. */
export function collar(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeDog.Affordance,
    AutoMovieArchetypeQuadrupedBody.Dimension
  >,
  rig: AutoMovieArchetypeQuadrupedBody.IRig,
  tack: AutoMovieArchetypeDog.ICollar,
): void {
  AutoMovieArchetypeQuadrupedLead.lay(builder, rig, "lead", tack, "dog");
}
