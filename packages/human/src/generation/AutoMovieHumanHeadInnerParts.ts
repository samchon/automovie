import type {
  IAutoMovieHumanHeadDome,
  IAutoMovieHumanHeadFeatures,
  IAutoMovieHumanHeadLayout,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { HUMAN_HEAD_INNER_PARTS_INSET } from "../internal/head/head-inner-parts/HUMAN_HEAD_INNER_PARTS_INSET";
import { humanHeadInnerPartsOf } from "../internal/head/head-inner-parts/humanHeadInnerPartsOf";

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
 *
 * @evidence contracts/common.md#principled-implementation Uses the supplied nasal triangle, retained ratio units and actual lip landmarks. Alar height ratios keep their vertical n-prn denominator when mapped into the tilted footprint; these ratios and cutter axes remain geometric conventions.
 * @evidence contracts/common.md#clear-and-simple-design Places a fixed set of inner views and returns their explicit parent/join metadata; Dome owns the shared cap source.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts No native-mesh fit, parent relocation or kernel-grazing profile change determines these sources. Existing positive-size floors and embedding allowances remain declared construction conventions.
 * @evidence contracts/common.md#meaningful-documentation States source units, prior denominators, tilted-frame projection, raw-cutter scope and unfinished openings/lining.
 * @evidence contracts/performance.md#efficient-algorithms Seven source requests use fixed vector arithmetic and cap station counts; material contacts additionally admit original scalars, order original source sites and search bounded native/plane brackets at their owners' costs.
 * @evidence contracts/performance.md#reuse-equivalent-work One nasal frame and shared source lip sites serve the related parts; each returned view is authored once per call.
 * @evidence contracts/performance.md#bound-retention-and-release-resources The caller owns the returned feature arrays. Temporary vectors and constants are call-local, with no retained figure cache or handles.
 */
export namespace AutoMovieHumanHeadInnerParts {
  /**
   * Depth of an inner part's base inside its parent, mm.
   *
   * @evidence contracts/common.md#principled-implementation Declares the existing 1.5 mm embedding allowance, not measured tissue thickness.
   * @evidence contracts/common.md#clear-and-simple-design One allowance serves the inner-part constructors.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts The allowance is independent of person, mesh and join outcome.
   * @evidence contracts/common.md#meaningful-documentation Names its embedding role and calibration millimetres.
   * @evidenceExclude contracts/performance.md#efficient-algorithms A scalar constant selects no algorithm.
   * @evidenceExclude contracts/performance.md#reuse-equivalent-work A scalar constant coordinates no computation.
   * @evidenceExclude contracts/performance.md#bound-retention-and-release-resources A scalar constant owns no retained population or handles.
   */
  export const INSET = HUMAN_HEAD_INNER_PARTS_INSET;

  /**
   * Every inner part of a person.
   *
   * @param plan The landmark skeleton.
   * @param parents The identical evaluated original parents, before any Boolean
   *   realization.
   * @returns The parts, each naming its parent.
   * @evidence contracts/common.md#principled-implementation Preserves Euclidean source landmarks, al-al apices and the retained alar vertical n-prn ratios; dividing by the nasal unit direction's Y component converts height to local long support.
   * @evidence contracts/common.md#clear-and-simple-design Shares one nasal frame and returns the explicit inner-part list for Composer, leaving joins to the tree.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts Does not fit a reference or shift a part after placement. The retained ratios, floors, embedding allowance and cutter axes are conventions rather than anatomical measurements.
   * @evidence contracts/common.md#meaningful-documentation Distinguishes alar ratio units, cap placement and the still-unrealized openings and lining.
   * @evidence contracts/performance.md#efficient-algorithms Seven requests combine fixed vector/cap work with original scalar admission, O(n log n) source-site ordering, bounded native contact/plane inverses and one prepared native curvature read per success.
   * @evidence contracts/performance.md#reuse-equivalent-work Reuses nasal directions and the original lip sites within this assembly; each view is produced once and borrowed by Composer.
   * @evidence contracts/performance.md#bound-retention-and-release-resources Returns caller-owned views and metadata, with call-local vectors and no cache, task or handle ownership.
   */
  export function of(
    plan: IAutoMovieHumanHeadLayout,
    parents: ReadonlyMap<string, IAutoMovieViewPart>,
    attempts?: IAutoMovieHumanHeadDome.IAttempt[],
  ): IAutoMovieHumanHeadFeatures.IFeature[] {
    return humanHeadInnerPartsOf(plan, parents, attempts);
  }
}
