import type {
  AutoMovieHumanSex,
  IAutoMovieAffineCoefficients,
  IAutoMovieHumanHeadIdentity,
} from "@automovie/interface";

import { HUMAN_HEAD_ARCS_TRAGION_DROP_ON_CIRCUMFERENCE } from "./HUMAN_HEAD_ARCS_TRAGION_DROP_ON_CIRCUMFERENCE";

/**
 * The tragion's drop below the vertex: the person's own ANSUR II tragion to top of head (head in FH) when given, else the women's or men's line on the head circumference.
 *
 * @param head The person's resolved head measures.
 * @param sex The person's sex.
 * @returns Vertex to tragion, vertical, mm.
 */
export function humanHeadArcsTragionDrop(
  head: IAutoMovieHumanHeadIdentity,
  sex: AutoMovieHumanSex,
): number {
  if (head.tragionTopOfHead !== undefined) return head.tragionTopOfHead;
  const fit: IAutoMovieAffineCoefficients =
    HUMAN_HEAD_ARCS_TRAGION_DROP_ON_CIRCUMFERENCE[sex === "female" ? 0 : 1];
  return fit.a + fit.b * head.circumference;
}
