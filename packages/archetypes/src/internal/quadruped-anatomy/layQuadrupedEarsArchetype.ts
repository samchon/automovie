import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedEars } from "../../animals/domestic/AutoMovieArchetypeQuadrupedEars";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { prepareQuadrupedEarsArchetype } from "../physical-properties/prepareQuadrupedEarsArchetype";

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
  prepareQuadrupedEarsArchetype(head, withers, profile).emit(
    builder,
    color,
    totalShare,
  );
}
