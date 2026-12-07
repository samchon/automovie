import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { DIGIT } from "./DIGIT";

/**
 * The part of the body a bone belongs to when several bones are one part: a
 * hand with its fingers, a foot with its toes.
 * Parameter bone: The bone.
 * Returns: The part's name; the bone's own otherwise.
 */
export function group(bone: AutoMovieHumanoidBone): AutoMovieHumanoidBone {
  const left: boolean = bone.startsWith("left");
  if (!left && !bone.startsWith("right")) return bone;
  if (bone.endsWith("Hand") || DIGIT.test(bone))
    return left ? "leftHand" : "rightHand";
  if (bone.endsWith("Foot") || bone.endsWith("Toes"))
    return left ? "leftFoot" : "rightFoot";
  return bone;
}
