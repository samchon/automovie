import type {
  AutoMovieHumanSex,
  IAutoMovieAffineCoefficients,
  IAutoMovieHumanHeadArcs,
  IAutoMovieHumanHeadIdentity,
} from "@automovie/interface";

import { HUMAN_HEAD_ARCS_ARCS } from "./HUMAN_HEAD_ARCS_ARCS";
import { HUMAN_HEAD_ARCS_ON_CIRCUMFERENCE } from "./HUMAN_HEAD_ARCS_ON_CIRCUMFERENCE";

/**
 * The person's six arcs.
 *
 * @param head The person's resolved head measures.
 * @param sex The person's sex.
 */
export function humanHeadArcsOf(
  head: IAutoMovieHumanHeadIdentity,
  sex: AutoMovieHumanSex,
): IAutoMovieHumanHeadArcs.IArcs {
  const k: 0 | 1 = sex === "female" ? 0 : 1;
  function arc(name: keyof IAutoMovieHumanHeadArcs.IArcs): number {
    const fit: IAutoMovieAffineCoefficients = HUMAN_HEAD_ARCS_ARCS[name][k];
    return (
      fit.a +
      fit.b *
        (HUMAN_HEAD_ARCS_ON_CIRCUMFERENCE.includes(name)
          ? head.circumference
          : head.faceWidth)
    );
  }
  return {
    coronal: head.bitragionCoronalArc ?? arc("coronal"),
    crinion: arc("crinion"),
    minimumFrontal: arc("minimumFrontal"),
    subnasale: head.bitragionSubnasaleArc ?? arc("subnasale"),
    menton: head.bitragionMentonArc ?? arc("menton"),
    submandibular: arc("submandibular"),
  };
}
