import type {
  IAutoMovieHumanEar,
  IAutoMovieHumanHeadDome,
  IAutoMovieHumanHeadFeatures,
  IAutoMovieHumanHeadLayout,
  IAutoMovieHumanPair,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { HUMAN_HEAD_EAR_PARTS_INSET } from "../internal/head/head-ear-parts/HUMAN_HEAD_EAR_PARTS_INSET";
import { humanHeadEarPartsOf } from "../internal/head/head-ear-parts/humanHeadEarPartsOf";

/**
 * Each auricle and the parts inside it, in the ear's own frame
 * (`AutoMovieHumanHeadEarFrame`):
 *
 * | Part                    | Parent    | Join  | Size from                                                                                                            |
 * | ----------------------- | --------- | ----- | -------------------------------------------------------------------------------------------------------------------- |
 * | auricle                 | head mass | merge | `ear.length` along the long axis, `ear.breadth` across, `ear.protrusion` out                                         |
 * | helix                   | auricle   | merge | curved path through the source plate's attachment, top and posterior guides; retained breadth-scaled ridge section |
 * | antihelix and two crura | auricle   | merge | three source paths with an explicit fork; retained breadth-scaled sections and inward distances                    |
 * | concha                  | auricle   | diff  | Cho g-h/b-k reference means and Zhu rim-plane depth, placed in the source plate's own plane                          |
 *
 * Retained relief/path offsets use breadth/31, as their original consumer
 * did. The source paths, oval conchal rim and along placement remain declared
 * modelling conventions, not individual survey predictions. Zhu's female depth
 * means are not a sex-specific law for all adults. Tragus, antitragus, canal
 * trim and lining remain unbuilt requirements.
 *
 * @evidence contracts/common.md#principled-implementation Authors each side from its own public dimensions and actual source plate. The helix centreline is offset inside the declared outer rim, while the antihelix and crura retain an explicit nonzero fork. Concha size/depth keep their distinct primary definitions and stated placement conventions.
 * @evidence contracts/common.md#clear-and-simple-design One plate per side supplies the four relief paths and conchal frame; the production tree owns their joins.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Uses no reference fit, unused forward-centre correction, fake cartilage thickness or parent-foot relocation. Plate chords and sampled guide bounds do not certify whole-ear extrema or joined skin.
 * @evidence contracts/common.md#meaningful-documentation Names public measurements, retained breadth scaling, normal/placement conventions and the still-unbuilt tragal/canal anatomy.
 * @evidence contracts/performance.md#efficient-algorithms Two side assemblies retain original-head/plate scalar-admission and query costs, linear path preparation, bounded helix extrema solves and conchal source-site ordering/native contact searches; lofts remain the composer's work.
 * @evidence contracts/performance.md#reuse-equivalent-work All paths on one side share the same plate and prepared plate guide; there is no cross-input cache or second ear assembly.
 * @evidence contracts/performance.md#bound-retention-and-release-resources The composer owns the returned views and join metadata. Source preparations and path-solve temporaries remain call-local, with no global figure retention.
 */
export namespace AutoMovieHumanHeadEarParts {
  /** Depth of a part's base inside its parent, mm. */
  export const INSET = HUMAN_HEAD_EAR_PARTS_INSET;

  /**
   * Both auricles and their parts.
   *
   * @param plan The landmark skeleton.
   * @param mass The actual original head source shared by this composition.
   * @param ears The two auricles' inputs, world mm.
   * @param tops Each auricle's top height, calibration mm, from its published
   *   place over the tragion.
   * @evidence contracts/common.md#principled-implementation Uses the source plate's c-j/p2/sa-sba frame for each own-side ear. The helix offset uses its existing circular section radius and an engine natural-source height bound; the conchal rim projects its long direction into its own plane.
   * @evidence contracts/common.md#clear-and-simple-design Keeps plate placement, four ridge paths and one conchal cut together while returning their original views and explicit parents for the tree.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts Adds no anatomical radius, reference displacement, endpoint clamp, private spline or post-join relocation. Failed source preparation remains an error.
   * @evidence contracts/common.md#meaningful-documentation Documents units, own-side inputs, original plate/relief roles, source-envelope scope and unresolved joins; helper prose explains the offset without claiming final attachment.
   * @evidence contracts/performance.md#efficient-algorithms Per side, head/plate readers retain original knot-admission/query costs and ridges prepare linear path sources. Up to sixty-four helix-control bisections invoke scalar extrema queries; concha adds parent admission, O(n log n) site ordering and bounded native contact/plane inverses.
   * @evidence contracts/performance.md#reuse-equivalent-work One frame/plate and prepared guide serve every relief on that side. The helix solve uses the same cumulative-chord/natural-source convention as the emitted ridge axis.
   * @evidence contracts/performance.md#bound-retention-and-release-resources Returned feature sources belong to the caller. Only their small path/source records survive; temporary preparations and callbacks have no global owner or cache.
   */
  export function of(
    plan: IAutoMovieHumanHeadLayout,
    mass: IAutoMovieViewPart,
    ears: IAutoMovieHumanPair<IAutoMovieHumanEar>,
    tops?: IAutoMovieHumanPair<number>,
    attempts?: IAutoMovieHumanHeadDome.IAttempt[],
  ): IAutoMovieHumanHeadFeatures.IFeature[] {
    return humanHeadEarPartsOf(plan, mass, ears, tops, attempts);
  }
}
