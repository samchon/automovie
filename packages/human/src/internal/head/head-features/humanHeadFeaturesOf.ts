import type {
  IAutoMovieHumanHeadDome,
  IAutoMovieHumanHeadFeatures,
  IAutoMovieHumanHeadLayout,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanHeadFeaturesPrepare } from "./humanHeadFeaturesPrepare";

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
export function humanHeadFeaturesOf(
  plan: IAutoMovieHumanHeadLayout,
  mass: IAutoMovieViewPart,
  attempts?: IAutoMovieHumanHeadDome.IAttempt[],
): IAutoMovieHumanHeadFeatures.IFeature[] {
  return humanHeadFeaturesPrepare(plan, mass, attempts).read();
}
