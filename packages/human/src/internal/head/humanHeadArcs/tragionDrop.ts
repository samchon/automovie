import type { AutoMovieHumanSex, IAutoMovieAffineCoefficients, IAutoMovieHumanHeadIdentity } from "@automovie/interface";

import { TRAGION_DROP_ON_CIRCUMFERENCE } from "./TRAGION_DROP_ON_CIRCUMFERENCE";

export function tragionDrop(
  head: IAutoMovieHumanHeadIdentity,
  sex: AutoMovieHumanSex,
): number {
  if (head.tragionTopOfHead !== undefined) return head.tragionTopOfHead;
  const fit: IAutoMovieAffineCoefficients =
    TRAGION_DROP_ON_CIRCUMFERENCE[sex === "female" ? 0 : 1];
  return fit.a + fit.b * head.circumference;
}
