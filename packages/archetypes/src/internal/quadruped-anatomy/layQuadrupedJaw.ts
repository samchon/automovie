import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { IQuadrupedJawGeometry } from "./IQuadrupedJawGeometry";
import type { IQuadrupedJawProfile } from "./IQuadrupedJawProfile";
import { geometryQuadrupedJaw } from "./geometryQuadrupedJaw";

/**
 * Lay the jaw capsule as the part `jaw`.
 * @param builder The body under construction.
 * @param head The neutral head capsule.
 * @param profile The authored jaw construction.
 * @param color The coat's colour.
 * @throws {RangeError} As `geometry` refuses.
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
