import type { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeDog } from "../../../animals/AutoMovieArchetypeDog";
import type { AutoMovieArchetypeQuadrupedBody } from "../../../animals/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedLead } from "../../../animals/AutoMovieArchetypeQuadrupedLead";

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
