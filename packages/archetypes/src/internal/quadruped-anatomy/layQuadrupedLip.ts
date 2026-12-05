import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";

import type { IQuadrupedLipProfile } from "./IQuadrupedLipProfile";
import type { IQuadrupedLipGeometry } from "./IQuadrupedLipGeometry";
import { geometryQuadrupedLip } from "./geometryQuadrupedLip";

/**
 * Lay the lip capsule as the part `lip`.
 * Parameter builder: The body under construction.
 * Parameter head: The neutral head capsule.
 * Parameter profile: The authored lip construction.
 * Parameter color: The coat's colour.
 * As `geometry` refuses.
 */
export function layQuadrupedLip<Id extends string, Dimension extends string>(
  builder: AutoMovieArchetypeBuilder<Id, Dimension>,
  head: Pick<
    AutoMovieArchetypeQuadrupedBody.IRig,
    "poll" | "nose" | "headRadius"
  >,
  profile: IQuadrupedLipProfile,
  color: string,
): void {
  const lip: IQuadrupedLipGeometry = geometryQuadrupedLip(head, profile);
  builder.rod("lip", lip.radius, lip.root, lip.tip, {
    color,
    round: true,
    share: 0,
  });
}
