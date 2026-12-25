import type {
  IAutoMovieHumanDentition,
  IAutoMovieHumanMouthPrior,
} from "@automovie/interface";

import { HUMAN_MOUTH_PRIOR_DECIDUOUS_LOWER } from "./HUMAN_MOUTH_PRIOR_DECIDUOUS_LOWER";
import { HUMAN_MOUTH_PRIOR_DECIDUOUS_UPPER } from "./HUMAN_MOUTH_PRIOR_DECIDUOUS_UPPER";
import { HUMAN_MOUTH_PRIOR_DISPLAY_FEMININE } from "./HUMAN_MOUTH_PRIOR_DISPLAY_FEMININE";
import { HUMAN_MOUTH_PRIOR_DISPLAY_MASCULINE } from "./HUMAN_MOUTH_PRIOR_DISPLAY_MASCULINE";
import { HUMAN_MOUTH_PRIOR_GUM } from "./HUMAN_MOUTH_PRIOR_GUM";
import { HUMAN_MOUTH_PRIOR_INTERMOLAR } from "./HUMAN_MOUTH_PRIOR_INTERMOLAR";
import { HUMAN_MOUTH_PRIOR_LIP_THICKNESS } from "./HUMAN_MOUTH_PRIOR_LIP_THICKNESS";
import { HUMAN_MOUTH_PRIOR_LOWER } from "./HUMAN_MOUTH_PRIOR_LOWER";
import { HUMAN_MOUTH_PRIOR_OCCLUSAL_CANT } from "./HUMAN_MOUTH_PRIOR_OCCLUSAL_CANT";
import { HUMAN_MOUTH_PRIOR_OVERBITE } from "./HUMAN_MOUTH_PRIOR_OVERBITE";
import { HUMAN_MOUTH_PRIOR_OVERJET } from "./HUMAN_MOUTH_PRIOR_OVERJET";
import { HUMAN_MOUTH_PRIOR_PALATE_INDEX } from "./HUMAN_MOUTH_PRIOR_PALATE_INDEX";
import { HUMAN_MOUTH_PRIOR_UPPER } from "./HUMAN_MOUTH_PRIOR_UPPER";
import type { IHumanDentition } from "./IHumanDentition";

/** Ratio of deciduous to permanent maxillary quadrant width sums, scaling the default intermolar width. */
const DECIDUOUS_ARCH_SCALE: number =
  HUMAN_MOUTH_PRIOR_DECIDUOUS_UPPER.reduce((sum, { width }) => sum + width, 0) /
  HUMAN_MOUTH_PRIOR_UPPER.reduce((sum, { width }) => sum + width, 0);

/**
 * Complete the measures of a person's teeth by the published means.
 *
 * @param given Measures known of this person.
 * @param sex Masculine (-1) to feminine (1).
 */
export function resolveHumanDentition(
  given: IAutoMovieHumanDentition | undefined,
  sex: number,
): IHumanDentition {
  const { set = "permanent", upper, lower, left, right, missing, gum, ...measures }: IAutoMovieHumanDentition = given ?? {};
  const feminine: number = (1 + Math.max(-1, Math.min(1, sex))) / 2;
  const upperPrior: readonly IAutoMovieHumanMouthPrior.ITooth[] =
    set === "deciduous" ? HUMAN_MOUTH_PRIOR_DECIDUOUS_UPPER : HUMAN_MOUTH_PRIOR_UPPER;
  const lowerPrior: readonly IAutoMovieHumanMouthPrior.ITooth[] =
    set === "deciduous" ? HUMAN_MOUTH_PRIOR_DECIDUOUS_LOWER : HUMAN_MOUTH_PRIOR_LOWER;
  const rows = (
    jaw: "upper" | "lower",
    mean: readonly IAutoMovieHumanMouthPrior.ITooth[],
    both: IAutoMovieHumanDentition.IQuadrant = {},
  ): IHumanDentition.IRows => {
    const row = (
      side: "left" | "right", own: IAutoMovieHumanDentition.IQuadrant = {},
    ): IAutoMovieHumanMouthPrior.ITooth[] => mean.map((tooth) => {
      const name = tooth.name as keyof IAutoMovieHumanDentition.IQuadrant;
      return {
        ...tooth,
        ...both[name],
        ...own[name],
        ...(missing?.includes(`${jaw}.${side}.${name}`) && { missing: true }),
      };
    });
    return { right: row("right", right?.[jaw]), left: row("left", left?.[jaw]) };
  };
  return {
    set,
    incisorDisplay: HUMAN_MOUTH_PRIOR_DISPLAY_MASCULINE +
      feminine * (HUMAN_MOUTH_PRIOR_DISPLAY_FEMININE - HUMAN_MOUTH_PRIOR_DISPLAY_MASCULINE),
    overbite: HUMAN_MOUTH_PRIOR_OVERBITE,
    overjet: HUMAN_MOUTH_PRIOR_OVERJET,
    intermolarWidth: set === "deciduous"
      ? HUMAN_MOUTH_PRIOR_INTERMOLAR * DECIDUOUS_ARCH_SCALE
      : HUMAN_MOUTH_PRIOR_INTERMOLAR,
    palatalIndex: HUMAN_MOUTH_PRIOR_PALATE_INDEX,
    occlusalCant: HUMAN_MOUTH_PRIOR_OCCLUSAL_CANT,
    upperLipThickness: HUMAN_MOUTH_PRIOR_LIP_THICKNESS,
    ...measures,
    upper: rows("upper", upperPrior, upper),
    lower: rows("lower", lowerPrior, lower),
    gum: { ...HUMAN_MOUTH_PRIOR_GUM, ...gum },
  };
}
