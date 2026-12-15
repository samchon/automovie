import type {
  IAutoMovieHumanHeadDome,
  IAutoMovieHumanHeadFeatures,
  IAutoMovieHumanHeadLayout,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { HUMAN_HEAD_INNER_PARTS_INSET } from "../../../internal/head/head-inner-parts/HUMAN_HEAD_INNER_PARTS_INSET";
import { humanHeadInnerPartsOf } from "../../../internal/head/head-inner-parts/humanHeadInnerPartsOf";

/**
 * The parts inside the face's parts, each joined to its own parent part:
 *
 * | Part                                | Parent                                   | Join        | Size from                                                                                                    |
 * | ----------------------------------- | ---------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------ |
 * | tip lobule                          | nose                                     | merge       | elliptical cap, as wide as the tip ball's breadth (`face.tipBall[2]` half nose widths), closing at pronasale |
 * | ala, each side                      | nose                                     | merge       | the alar lobule (`face.ala`) beside the subnasale at half `nose.width`                                       |
 * | nostril, each side                  | nose (material contact: that side's ala) | diff        | the nostril's size and centre in the base (`face.nostrilSize`, `face.nostrilCentre`)                         |
 * | philtral groove                     | head mass                                | diff        | the philtrum's depth and half width (`face.philtrum`), subnasale to labrale superius                         |
 * | mentolabial sulcus                  | head mass                                | diff        | Legan and Burstone's sulcus depth (`profile.sulcus`) at the sublabiale                                       |
 * | helix, antihelix, concha, each side | auricle                                  | merge, diff | drawn in the ear's own frame (`AutoMovieHumanHeadEarParts`)                                                  |
 *
 * Nasal sizes retain declared prior ratios of the supplied nasal triangle. Alar
 * centre and upper/lower heights use the prior's vertical n-prn span; projected
 * long supports preserve those heights in the tilted nasal frame. Philtrum uses
 * the actual source Sn-ls chord. The labiomental depth is perpendicular to the
 * actual source Li-Pg line (Legan/Burstone 1980), with its midpoint and
 * footprint still geometric placement conventions. These raw cutters establish
 * neither a through opening nor a lining.
 */
export namespace AutoMovieHumanHeadInnerParts {
  /**
   * Depth of an inner part's base inside its parent, mm.
   */
  export const INSET = HUMAN_HEAD_INNER_PARTS_INSET;

  /**
   * Every inner part of a person.
   *
   * @param plan The landmark skeleton.
   * @param parents The identical evaluated original parents, before any Boolean
   *   realization.
   * @returns The parts, each naming its parent.
   */
  export function of(
    plan: IAutoMovieHumanHeadLayout,
    parents: ReadonlyMap<string, IAutoMovieViewPart>,
    attempts?: IAutoMovieHumanHeadDome.IAttempt[],
  ): IAutoMovieHumanHeadFeatures.IFeature[] {
    return humanHeadInnerPartsOf(plan, parents, attempts);
  }
}
