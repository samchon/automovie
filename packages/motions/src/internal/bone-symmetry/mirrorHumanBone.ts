import type { AutoMovieHumanoidBone } from "@automovie/interface";

/** Swap the side prefix of a canonical bone, leaving the midline intact. */
export function mirrorHumanBone(
  bone: AutoMovieHumanoidBone,
): AutoMovieHumanoidBone {
  if (bone.startsWith("left"))
    return `right${bone.slice(4)}` as AutoMovieHumanoidBone;
  if (bone.startsWith("right"))
    return `left${bone.slice(5)}` as AutoMovieHumanoidBone;
  return bone;
}
