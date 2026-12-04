import type { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeQuadrupedBody } from "../../../animals/AutoMovieArchetypeQuadrupedBody";

import type { IProfile } from "./IProfile";
import type { IGeometry } from "./IGeometry";
import { geometry } from "./geometry";

/**
 * Lay the jaw capsule as the part `jaw`.
 * Parameter builder: The body under construction.
 * Parameter head: The neutral head capsule.
 * Parameter profile: The authored jaw construction.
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
  const jaw: IGeometry = geometry(head, profile);
  builder.rod("jaw", jaw.radius, jaw.hinge, jaw.chin, {
    color,
    round: true,
    share: 0,
  });
}
