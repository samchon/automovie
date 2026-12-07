import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * The sitting-back contact predicate observes only the two knee frames.
 */
export const KNEES: readonly AutoMovieHumanoidBone[] = [
  "leftLowerLeg",
  "rightLowerLeg",
];
