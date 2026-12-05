import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { otherSide } from "./otherSide";
import { OPPOSITES } from "./OPPOSITES";

/**
 * A bone's name on the other side.
 * Parameter bone: The bone.
 * Returns: The other side's, or the bone itself on the midline.
 */
export function opposite(bone: AutoMovieHumanoidBone): AutoMovieHumanoidBone;

/**
 * Mirror a bone name carried by a custom rig.
 */
export function opposite(bone: string): string;

export function opposite(bone: string): string {
  const index: number | undefined =
    AutoMovieEngineBoneIndex[bone as AutoMovieHumanoidBone];
  return index === undefined ? otherSide(bone) : OPPOSITES[index]!;
}
