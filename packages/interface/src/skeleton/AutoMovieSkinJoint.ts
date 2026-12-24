import type { AutoMovieHumanJointName } from "../human/construction/AutoMovieHumanJointName";
import type { AutoMovieHumanoidBone } from "./AutoMovieHumanoidBone";
import type { AutoMovieSkinHelperBone } from "./AutoMovieSkinHelperBone";

/**
 * Joint identifier admitted in a mesh skin palette, a morph target driver or an
 * expression binding: an anatomical pivot, canonical humanoid bone or a declared helper,
 * a skin's roll helper or a skeleton's helper.
 *
 * @todo Waits for the engine to resolve joints by the identifiers a rig
 *   declares. Then a joint identifier, resolved to an index once, replaces the
 *   bone names here.
 */
export type AutoMovieSkinJoint =
  | AutoMovieHumanJointName
  | AutoMovieHumanoidBone
  | AutoMovieSkinHelperBone;
