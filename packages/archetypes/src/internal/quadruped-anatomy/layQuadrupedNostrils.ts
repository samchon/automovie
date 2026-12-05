import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";

import type { IQuadrupedNostrilsProfile } from "./IQuadrupedNostrilsProfile";
import type { IQuadrupedNostrilsGeometry } from "./IQuadrupedNostrilsGeometry";
import { geometryQuadrupedNostrils } from "./geometryQuadrupedNostrils";

/**
 * Lay the nostrils as the parts `leftNostril` and `rightNostril`.
 * Parameter builder: The body under construction.
 * Parameter head: The neutral head capsule.
 * Parameter profile: The authored construction.
 * Parameter color: The coat's colour.
 * As `geometry` refuses.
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
  const pair: IQuadrupedNostrilsGeometry = geometryQuadrupedNostrils(head, profile);
  builder.ball("leftNostril", pair.radius, pair.left, { color, share: 0 });
  builder.ball("rightNostril", pair.radius, pair.right, { color, share: 0 });
}
