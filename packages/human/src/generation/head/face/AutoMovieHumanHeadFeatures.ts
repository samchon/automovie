import type {
  IAutoMovieHumanHeadDome,
  IAutoMovieHumanHeadFeatures,
  IAutoMovieHumanHeadLayout,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { HUMAN_HEAD_FEATURES_INSET } from "../../../internal/head/head-features/HUMAN_HEAD_FEATURES_INSET";
import { humanHeadFeaturesNames } from "../../../internal/head/head-features/humanHeadFeaturesNames";
import { humanHeadFeaturesOf } from "../../../internal/head/head-features/humanHeadFeaturesOf";
import { humanHeadFeaturesPrepare } from "../../../internal/head/head-features/humanHeadFeaturesPrepare";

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
 */
export namespace AutoMovieHumanHeadFeatures {
  /**
   * Existing nominal inward embedding allowance, calibration mm.
   */
  export const INSET = HUMAN_HEAD_FEATURES_INSET;

  /**
   * Every face part of a person.
   *
   * @param plan The landmark skeleton.
   * @param mass The identical head-mass source whose origin, outlines and
   *   fullness place its neighbours.
   * @returns The parts, both sides of a pair each built in its own frame.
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
