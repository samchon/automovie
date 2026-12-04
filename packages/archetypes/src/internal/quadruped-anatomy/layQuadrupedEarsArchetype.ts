import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";

import { AutoMovieArchetypeQuadrupedEars } from "../../animals/AutoMovieArchetypeQuadrupedEars";

/** Add the two plates after admitting all dimensions and both complete roots. */
export function layQuadrupedEarsArchetype<Id extends string, Dimension extends string>(
  builder: AutoMovieArchetypeBuilder<Id, Dimension>,
  head: Pick<
    AutoMovieArchetypeQuadrupedBody.IRig,
    "poll" | "nose" | "headRadius"
  >,
  withers: number,
  profile: AutoMovieArchetypeQuadrupedEars.IProfile,
  color: string,
  totalShare?: number,
): void {
  AutoMovieArchetypeQuadrupedEars.prepare(head, withers, profile).emit(builder, color, totalShare);
}
