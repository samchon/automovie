import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";

import type { IQuadrupedJawProfile } from "./IQuadrupedJawProfile";
import type { IQuadrupedJawGeometry } from "./IQuadrupedJawGeometry";
import { geometryQuadrupedJaw } from "./geometryQuadrupedJaw";

/**
 * Lay the jaw capsule as the part `jaw`.
 * Parameter builder: The body under construction.
 * Parameter head: The neutral head capsule.
 * Parameter profile: The authored jaw construction.
 * Parameter color: The coat's colour.
 * As `geometry` refuses.
 */
export function layQuadrupedJaw<Id extends string, Dimension extends string>(
  builder: AutoMovieArchetypeBuilder<Id, Dimension>,
  head: Pick<
    AutoMovieArchetypeQuadrupedBody.IRig,
    "poll" | "nose" | "headRadius"
  >,
  profile: IQuadrupedJawProfile,
  color: string,
): void {
  const jaw: IQuadrupedJawGeometry = geometryQuadrupedJaw(head, profile);
  builder.rod("jaw", jaw.radius, jaw.hinge, jaw.chin, {
    color,
    round: true,
    share: 0,
  });
}
