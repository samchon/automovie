import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHeadLayout,
  IAutoMovieHumanHeadLipContact,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanHeadLipPartMidline } from "../../../internal/head/head-lip-part/humanHeadLipPartMidline";
import { humanHeadLipPartOf } from "../../../internal/head/head-lip-part/humanHeadLipPartOf";

/**
 * Lip views across the mouth, with a shared resting contact curve. Each
 * section's u axis follows the own actual-parent border/resting chord, so the
 * supplied vermilion height is a Euclidean distance, not a Y projection.
 *
 * The upper border passes the centre and both crista philtri. Their width
 * relative to mouth width uses FaceBase adult means (women 11.8/48.1, men
 * 13.3/50.9). Their unknown rise is the unique natural cubic of least bending
 * whose derivative vanishes at those two peaks: geometric fairing, not a
 * measured bow depth. The common LS/LI datum supplies each chord's midline
 * independently of section relief. The latter is an explicit shape prior, not a
 * measured clinical peak or a target for that peak. Both lips borrow one
 * complete native parent field. Their resting contact and their borders at
 * other heights read its actual forward branch. Source:
 * docs/sources/weinberg-2016-3d-facial-norms.md.
 */
export namespace AutoMovieHumanHeadLipPart {
  /**
   * Draw one lip; its planes remain parallel while their centres follow the
   * contact and border. The tree must preserve these actual planes, rather than
   * reinterpret this axis as a rotation-minimizing path.
   *
   * @param plan Common border datums and public distances, calibration mm.
   * @param upper Whether to author the upper lip.
   * @param mass The identical original material parent.
   * @param attachment One native contact field borrowed by both lips.
   * @returns The original lip source, retaining its actual parent callback.
   */
  export function of(
    plan: IAutoMovieHumanHeadLayout,
    upper: boolean,
    mass: IAutoMovieViewPart,
    attachment: IAutoMovieHumanHeadLipContact.IContact | undefined = undefined,
  ): IAutoMovieViewPart {
    return humanHeadLipPartOf(plan, upper, mass, attachment);
  }

  /**
   * The own source's ls or li at the midline, calibration mm. Its distance to
   * stomion is the supplied Euclidean vermilion height.
   */
  export function midline(
    plan: IAutoMovieHumanHeadLayout,
    upper: boolean,
  ): AutoMovieVector3Tuple {
    return humanHeadLipPartMidline(plan, upper);
  }
}
