import type { AutoMovieHumanSex, IAutoMovieAffineCoefficients, IAutoMovieHumanHeadArcs, IAutoMovieHumanHeadIdentity } from "@automovie/interface";

import { ARCS } from "./ARCS";
import { ON_CIRCUMFERENCE } from "./ON_CIRCUMFERENCE";

export function of(
  head: IAutoMovieHumanHeadIdentity,
  sex: AutoMovieHumanSex,
): IAutoMovieHumanHeadArcs.IArcs {
  const k: 0 | 1 = sex === "female" ? 0 : 1;
  function arc(name: keyof IAutoMovieHumanHeadArcs.IArcs): number {
    const fit: IAutoMovieAffineCoefficients = ARCS[name][k];
    return (
      fit.a +
      fit.b *
        (ON_CIRCUMFERENCE.includes(name)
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
