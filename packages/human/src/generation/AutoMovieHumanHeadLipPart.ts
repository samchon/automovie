import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHeadLayout,
  IAutoMovieHumanHeadLipContact,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanHeadLipPartMidline } from "../internal/head/head-lip-part/humanHeadLipPartMidline";
import { humanHeadLipPartOf } from "../internal/head/head-lip-part/humanHeadLipPartOf";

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
 *
 * @evidence contracts/common.md#principled-implementation Owns the original borders, shared contact and section frame from supplied distances plus explicitly stated fairing and attachment conventions.
 * @evidence contracts/common.md#clear-and-simple-design One builder returns one upper or lower view; neither lip reads the sibling's output.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Does not fit f1 or move the completed lip onto a parent; the unknown bow rise is not represented as survey data.
 * @evidence contracts/common.md#meaningful-documentation Distinguishes Euclidean chord, anatomical site, population ratio and geometric convention, and states the parallel-plane axis requirement.
 * @evidence contracts/performance.md#efficient-algorithms Fixed-size bow solves precede linear border preparation. One parent admission serves the field; each uncached axis read uses an outline lookup and the contact owner's bounded native chord inverse and world2 queries.
 * @evidence contracts/performance.md#reuse-equivalent-work Each lip uses the same declared contact law and one prepared own border.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Only the returned view and its call-owned spline/axis closure survive.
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
   * @evidence contracts/common.md#principled-implementation Both resting guides evaluate the same native parent curve; each other border reads that same parent's actual height, with the supplied Euclidean midline distance and the declared lateral bow.
   * @evidence contracts/common.md#clear-and-simple-design Original source functions own all four outlines and the axis; the engine performs the loft.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts Keeps hidden roots separate from visible borders and uses no emitted mesh, parent-foot translation or person branch.
   * @evidence contracts/common.md#meaningful-documentation Explains border fairing, parallel lateral planes, native incidence and Euclidean distances; true corners retain a finite frame value while physical frame2 is unavailable.
   * @evidence contracts/performance.md#efficient-algorithms Border preparation is linear in named sites. A default contact admits the parent once; each uncached section uses one outline reading and the contact owner's at-most-48-step chord inverse, original section inverses and world2 queries. Selected-coordinate jets add constant vector arithmetic.
   * @evidence contracts/performance.md#reuse-equivalent-work The prepared border supplies both frames and supporting outlines; one last-section record shares repeated at/jet and polar queries without retaining a growing station cache.
   * @evidence contracts/performance.md#bound-retention-and-release-resources Returns one call-owned view, with no global generated data.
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
   *
   * @evidence contracts/common.md#principled-implementation Reads the common material-source datum used by the lip builder; the public border chord is independent of clinical peak protrusion and profile residuals.
   * @evidence contracts/common.md#clear-and-simple-design Publishes the generating site to philtrum and sulcus consumers without building or observing the sibling part.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts Does not project onto a parent, introduce a new measured site or fit an individual.
   * @evidence contracts/common.md#meaningful-documentation Names ls/li, units, shared owner and the Euclidean metric.
   * @evidence contracts/performance.md#efficient-algorithms Constant vector arithmetic without a loft or spline solve.
   * @evidence contracts/performance.md#reuse-equivalent-work Reads the canonical datum also consumed by the material profile; the border builder independently reads that actual parent field.
   * @evidence contracts/performance.md#bound-retention-and-release-resources Returns one owned three-number site and retains nothing.
   */
  export function midline(
    plan: IAutoMovieHumanHeadLayout,
    upper: boolean,
  ): AutoMovieVector3Tuple {
    return humanHeadLipPartMidline(plan, upper);
  }
}
