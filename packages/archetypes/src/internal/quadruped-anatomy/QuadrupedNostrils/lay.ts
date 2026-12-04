import type { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeQuadrupedBody } from "../../../animals/AutoMovieArchetypeQuadrupedBody";

import type { IProfile } from "./IProfile";
import type { IGeometry } from "./IGeometry";
import { geometry } from "./geometry";

/**
 * Lay the nostrils as the parts `leftNostril` and `rightNostril`.
 * Parameter builder: The body under construction.
 * Parameter head: The neutral head capsule.
 * Parameter profile: The authored construction.
 * Parameter color: The coat's colour.
 * As `geometry` refuses.
 */
export function lay<Id extends string, Dimension extends string>(
  builder: AutoMovieArchetypeBuilder<Id, Dimension>,
  head: Pick<
    AutoMovieArchetypeQuadrupedBody.IRig,
    "poll" | "nose" | "headRadius"
  >,
  profile: IProfile,
  color: string,
): void {
  const pair: IGeometry = geometry(head, profile);
  builder.ball("leftNostril", pair.radius, pair.left, { color, share: 0 });
  builder.ball("rightNostril", pair.radius, pair.right, { color, share: 0 });
}
