import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { IQuadrupedNostrilsGeometry } from "./IQuadrupedNostrilsGeometry";
import type { IQuadrupedNostrilsProfile } from "./IQuadrupedNostrilsProfile";
import { geometryQuadrupedNostrils } from "./geometryQuadrupedNostrils";

/**
 * Lay the nostrils as the parts `leftNostril` and `rightNostril`.
 * @param builder The body under construction.
 * @param head The neutral head capsule.
 * @param profile The authored construction.
 * @param color The coat's colour.
 * @throws {RangeError} As `geometry` refuses.
 */
export function layQuadrupedNostrils<Id extends string, Dimension extends string>(
  builder: AutoMovieArchetypeBuilder<Id, Dimension>,
  head: Pick<
    AutoMovieArchetypeQuadrupedBody.IRig,
    "poll" | "nose" | "headRadius"
  >,
  profile: IQuadrupedNostrilsProfile,
  color: string,
): void {
  const pair: IQuadrupedNostrilsGeometry = geometryQuadrupedNostrils(
    head,
    profile,
  );
  builder.ball("leftNostril", pair.radius, pair.left, { color, share: 0 });
  builder.ball("rightNostril", pair.radius, pair.right, { color, share: 0 });
}
