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
 */
export function humanHeadFeaturesOf(
  plan: IAutoMovieHumanHeadLayout,
  mass: IAutoMovieViewPart,
  attempts?: IAutoMovieHumanHeadDome.IAttempt[],
): IAutoMovieHumanHeadFeatures.IFeature[] {
  return humanHeadFeaturesPrepare(plan, mass, attempts).read();
}
