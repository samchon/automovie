import type {
  IAutoMovieHumanHeadDome,
  IAutoMovieHumanHeadFeatures,
  IAutoMovieHumanHeadLayout,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { HUMAN_HEAD_FEATURES_INSET } from "../internal/head/head-features/HUMAN_HEAD_FEATURES_INSET";
import { humanHeadFeaturesNames } from "../internal/head/head-features/humanHeadFeaturesNames";
import { humanHeadFeaturesOf } from "../internal/head/head-features/humanHeadFeaturesOf";
import { humanHeadFeaturesPrepare } from "../internal/head/head-features/humanHeadFeaturesPrepare";

/**
 * The face's parts that join the head mass, each drawn from its views in its
 * own frame, with the operator that joins it and the landmark it stands on.
 *
 * | Part                | Views from                                                                                                                                                                                                        | Join  |
 * | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
 * | nose                | own nasal-chord frame, flat-maximum prn fairing and retained dorsal widths (`AutoMovieHumanHeadNosePart`)                                                                                                         | merge |
 * | upper and lower lip | own Euclidean vermilion chord, shared contact and source Cupid's bow (`AutoMovieHumanHeadLipPart`)                                                                                                                | merge |
 * | orbit, each side    | a dome cutter over the fissure's place on the head mass's own section (`AutoMovieHumanHeadMassPart.frontAt`): the fissure's length and height, back to the lid margin (`face.eyeRecess` behind the nasion's skin) | diff  |
 *
 * Each dome's stem extends twice the estimated host sagitta behind its cap base
 * (`AutoMovieHumanHeadDome.sagitta`). This local estimate does not prove
 * whole-footprint containment or a successful intersection. The brow ridge,
 * forehead eminence, malar eminence, cheek and chin pad have no part: P already
 * passes their skin, or no law gives their projection over the head mass. The
 * original mass itself owns the supplied zygion width; an outward dome cannot
 * narrow an already wider flank. Each part's own laws (#3053 to #3056) refine
 * these.
 *
 * @evidence contracts/common.md#principled-implementation Places the nose, lips and own-side orbital cutters from their actual source landmarks and head-mass section reads. Sagitta and the nasion-profile eye seat remain construction estimates, with intersection and opening checks owned downstream.
 * @evidence contracts/common.md#clear-and-simple-design Returns one fixed feature list with parent, operator and search metadata; the part owners define the curves and HeadTree defines their joins.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts No native reference fit or post-join relocation enters this assembly. The inset floor, recess and profile choices remain declared conventions rather than measured tissue thickness or containment proofs.
 * @evidence contracts/common.md#meaningful-documentation Distinguishes original features, orbital cutters, estimated embedding and unfinished openings from a completed skin.
 * @evidence contracts/performance.md#efficient-algorithms A fixed feature set uses original parent scalar preparations, source-site ordering and bounded native contact inverses at their owners' costs. The lips share one prepared native contact; each cap has a fixed station count.
 * @evidence contracts/performance.md#reuse-equivalent-work Each feature is constructed once and its original source is returned for Composer; the paired orbits use their own input fields through the same builder.
 * @evidence contracts/performance.md#bound-retention-and-release-resources The caller owns the returned views and metadata. This namespace holds only scalar constants and functions, with no retained figure, cache or handle.
 */
export namespace AutoMovieHumanHeadFeatures {
  /**
   * Existing nominal inward embedding allowance, calibration mm.
   *
   * @evidence contracts/common.md#principled-implementation Declares the retained 3 mm allowance separately from the host-sagitta estimate and actual intersection checks.
   * @evidence contracts/common.md#clear-and-simple-design One scalar serves this feature assembly.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts The allowance is not measured tissue thickness, a person branch or a response to a failed join.
   * @evidence contracts/common.md#meaningful-documentation States its nominal embedding role and calibration units.
   * @evidenceExclude contracts/performance.md#efficient-algorithms A scalar constant chooses no algorithm.
   * @evidenceExclude contracts/performance.md#reuse-equivalent-work A scalar constant coordinates no work.
   * @evidenceExclude contracts/performance.md#bound-retention-and-release-resources A scalar constant retains no resources.
   */
  export const INSET = HUMAN_HEAD_FEATURES_INSET;

  /**
   * Every face part of a person.
   *
   * @param plan The landmark skeleton.
   * @param mass The identical head-mass source whose origin, outlines and
   *   fullness place its neighbours.
   * @returns The parts, both sides of a pair each built in its own frame.
   * @evidence contracts/common.md#principled-implementation Reads the actual mass's nasal forward fall and each orbital front/radius, authors the same public nasal/lip sources, and retains each eye's own dimensions in an inward recess cutter.
   * @evidence contracts/common.md#clear-and-simple-design Builds one nose, two lips and two orbit records; each source owner and the tree's join owner retain their separate jobs.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts Reads no native mesh or join result. The 3 mm floor and profile/recess seat are explicit modelling choices, not certified containment or an eyelid opening.
   * @evidence contracts/common.md#meaningful-documentation Identifies actual mass ownership, calibration-mm placement and original-source output; join metadata does not certify realized skin.
   * @evidence contracts/performance.md#efficient-algorithms Five feature sources retain their original scalar-admission and bounded section-inversion costs; one shared lip contact serves both lips, while orbital contacts sort original sites and search bounded native/plane brackets before curvature and fixed-size cap work.
   * @evidence contracts/performance.md#reuse-equivalent-work The supplied mass is borrowed for placement rather than rebuilt, and every source is returned once for Composer's retained declaration/loft.
   * @evidence contracts/performance.md#bound-retention-and-release-resources Returned views and metadata belong to the caller; temporary arrays and the local orbit builder add no cache, background work or retained external handle.
   */
  export function of(
    plan: IAutoMovieHumanHeadLayout,
    mass: IAutoMovieViewPart,
    attempts?: IAutoMovieHumanHeadDome.IAttempt[],
  ): IAutoMovieHumanHeadFeatures.IFeature[] {
    return humanHeadFeaturesOf(plan, mass, attempts);
  }

  /**
   * Names of these same five factory slots; no parent input or geometry is
   * required.
   */
  export function names(): string[] {
    return humanHeadFeaturesNames();
  }

  /**
   * Prepare the five original factories; no host read or regional constructor
   * runs here.
   */
  export function prepare(
    plan: IAutoMovieHumanHeadLayout,
    mass: IAutoMovieViewPart,
    attempts?: IAutoMovieHumanHeadDome.IAttempt[],
  ): IAutoMovieHumanHeadFeatures.IPrepared {
    return humanHeadFeaturesPrepare(plan, mass, attempts);
  }
}
