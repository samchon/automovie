import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { IQuadrupedLipGeometry } from "./IQuadrupedLipGeometry";
import type { IQuadrupedLipProfile } from "./IQuadrupedLipProfile";
import { geometryQuadrupedLip } from "./geometryQuadrupedLip";

/**
 * Lay the lip capsule as the part `lip`.
 * @param builder The body under construction.
 * @param head The neutral head capsule.
 * @param profile The authored lip construction.
 * @param color The coat's colour.
 * @throws {RangeError} As `geometry` refuses.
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
