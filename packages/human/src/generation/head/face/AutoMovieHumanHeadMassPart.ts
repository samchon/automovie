import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHeadLayout,
  IAutoMovieHumanHeadMassPart,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { HUMAN_HEAD_MASS_PART_HEIGHT_DEPTH } from "../../../internal/head/head-mass-part/HUMAN_HEAD_MASS_PART_HEIGHT_DEPTH";
import { HUMAN_HEAD_MASS_PART_ORDER } from "../../../internal/head/head-mass-part/HUMAN_HEAD_MASS_PART_ORDER";
import { HUMAN_HEAD_MASS_PART_SAMPLES } from "../../../internal/head/head-mass-part/HUMAN_HEAD_MASS_PART_SAMPLES";
import { HUMAN_HEAD_MASS_PART_SPACING } from "../../../internal/head/head-mass-part/HUMAN_HEAD_MASS_PART_SPACING";
import { humanHeadMassPartCervical } from "../../../internal/head/head-mass-part/humanHeadMassPartCervical";
import { humanHeadMassPartFrontAt } from "../../../internal/head/head-mass-part/humanHeadMassPartFrontAt";
import { humanHeadMassPartFrontRadiusAt } from "../../../internal/head/head-mass-part/humanHeadMassPartFrontRadiusAt";
import { humanHeadMassPartHalfWidth } from "../../../internal/head/head-mass-part/humanHeadMassPartHalfWidth";
import { humanHeadMassPartOf } from "../../../internal/head/head-mass-part/humanHeadMassPartOf";
import { humanHeadMassPartSideAt } from "../../../internal/head/head-mass-part/humanHeadMassPartSideAt";

/**
 * The head mass and its neck (cranium, face and neck without the nose,
 * lips and ears) as a part drawn from its three views, the input of the
 * view-to-section operator (`AutoMovieCoreViewLoft`).
 *
 * - Side view: the actual upper front source and lower conic-template band
 *   share their endpoint value and parameter jets through one root-clock
 *   bridge. A clinical cohort's C is not a skin point or flat skin jet.
 *   B, the median back profile
 *   (`AutoMovieHumanHeadBackProfile`), down the nape to the neck ring.
 * - Front view: L, the head's front-view silhouette, one outline through
 *   the vertex, the eurion's level (half the head breadth), the tragion's
 *   (half the cranial base width t-t), the gonion's (half go-go) and the
 *   neck's original radius source, whose normal plane and named base path
 *   have distinct measurement definitions.
 * - Axis: parallel level planes whose source origin drifts from the neck
 *   centre to the skull's centre. An axis leaning to the neck tilted
 *   the sections under the tragion, so the lowest ran from behind the ear to
 *   under the chin and their outlines flared out past the jaw.
 * - Fullness: the vault's quarters take the conic shoulder of the
 *   retained horizontal super-ellipse proxy
 *   (`AutoMovieHumanHeadVault.closing`, `r = 2^(1 - 1/n) - 1`, the share of
 *   the diagonal point of `|x/a|^n + |z/b|^n = 1`); the face's front quarters
 *   depart to the face plan's exponent under the nasion and return to the
 *   vault's over the forehead.
 *
 * The vertex is a pole. The actual lower domain starts at the supplied
 * regular neck boundary. Original support controls below it preserve the
 * same scalar functions without exposing an overlap. Public head-tape closure on the actual oblique source path
 * remains distinct from the horizontal proxy and the final joined skin.
 */
export namespace AutoMovieHumanHeadMassPart {
  /**
   * Control points per rendered section, a multiple of four.
   */
  export const ORDER = HUMAN_HEAD_MASS_PART_ORDER;

  /**
   * Ring samples of the emitted chain, distinct from original source knots.
   */
  export const SAMPLES = HUMAN_HEAD_MASS_PART_SAMPLES;

  /**
   * Largest retained source-station interval, calibration mm.
   */
  export const SPACING = HUMAN_HEAD_MASS_PART_SPACING;

  /**
   * The head mass as a view part.
   *
   * @param plan The landmark skeleton, the vault exponent solved.
   * @param faceExponent The face plan's super-ellipse exponent (`AutoMovieHumanFacePlan.exponent`); absent, the head prior's row.
   * @param bottom The neck base's station, inside the trunk; absent, the neck ring's height.
   * @returns The part, chain name `head.mass`.
   */
  export function of(
    plan: IAutoMovieHumanHeadLayout,
    faceExponent?: number,
    bottom?: number,
  ): IAutoMovieViewPart {
    return humanHeadMassPartOf(plan, faceExponent, bottom);
  }

  /**
   * Clinical C from Legan and Burstone 1980 pp745-746, Fig1 and Table1.
   * Their constructed Gn' is Sn-Pg' intersected by the line from Me'
   * making Sn-Gn'-C=100 degrees. C then stands Sn-Gn'/1.2 along that
   * posterior line. The posterior branch and population means are explicit
   * construction assumptions; neither contour Gn nor an individual neck
   * tangent/curvature is supplied by the public inputs. This is a sagittal
   * two-dimensional segment ratio, not a vertical-height projection.
   *
   * @param plan The landmark skeleton.
   * @returns `[x, y]`, mm.
   */
  export function cervical(
    plan: IAutoMovieHumanHeadLayout,
  ): IAutoMovieHumanHeadMassPart.CervicalResult {
    return humanHeadMassPartCervical(plan);
  }

  /**
   * Sagittal segment ratio Sn-Gn'/C-Gn', not a vertical projection (Legan and Burstone 1980).
   */
  export const HEIGHT_DEPTH = HUMAN_HEAD_MASS_PART_HEIGHT_DEPTH;

  /**
   * Forward attachment on the mass's actual original level-section curves,
   * at a world height and lateral place. Both outlines and quarter fullness
   * use their common engine source owner, including the authored origin.
   * This reads no mesh, completed skin or compensating parent-foot move.
   *
   * @param part The actual head mass source used by this composition.
   * @param y Height, mm.
   * @param z Lateral place, mm; its side does not matter.
   * @returns Forward place, mm. Invalid support or an outside lateral place throws.
   */
  export function frontAt(
    part: IAutoMovieViewPart,
    y: number,
    z: number,
  ): number {
    return humanHeadMassPartFrontAt(part, y, z);
  }

  /**
   * Local transverse radius, not a footprint minimum or a measured tissue radius.
   */
  export function frontRadiusAt(
    part: IAutoMovieViewPart,
    y: number,
    z: number,
  ): number {
    return humanHeadMassPartFrontRadiusAt(part, y, z);
  }

  /**
   * Scalp point on the identical original level section, at a chosen X/Y.
   * A lateral line is the explicit geometric direction used for the ear's
   * p2 datum; Cho Figure 1 does not specify a world-space normal formula.
   * This evaluates the authored section, never a realized parent mesh.
   */
  export function sideAt(
    part: IAutoMovieViewPart,
    y: number,
    x: number,
    sign: 1 | -1,
  ): AutoMovieVector3Tuple {
    return humanHeadMassPartSideAt(part, y, x, sign);
  }

  /**
   * The front-view silhouette L's half width at a height: the parts merged onto
   * the head mass add to it (the zygoma at the zygion).
   *
   * @param plan The landmark skeleton.
   * @param y Height, mm.
   */
  export function halfWidth(
    plan: IAutoMovieHumanHeadLayout,
    y: number,
  ): number {
    return humanHeadMassPartHalfWidth(plan, y);
  }
}
