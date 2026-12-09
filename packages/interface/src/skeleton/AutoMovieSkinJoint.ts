import type { AutoMovieHumanoidBone } from "./AutoMovieHumanoidBone";
import type { AutoMovieSkinHelperBone } from "./AutoMovieSkinHelperBone";

/**
 * Joint identifier admitted in a mesh skin palette: either a canonical
 * humanoid bone or a declared roll-constrained twist helper.
 */
export type AutoMovieSkinJoint =
  | AutoMovieHumanoidBone
  | AutoMovieSkinHelperBone;
