import type { AutoMovieHumanoidBone } from "@automovie/interface";

/*
 * The bone on the other side of the body.
 * Parameter bone: A bone.
 * Returns: Its left or right twin, or the bone itself on the midline.
 */
export function mirrorHumanBone(bone: AutoMovieHumanoidBone): AutoMovieHumanoidBone {
  if (bone.startsWith("left"))
    return `right${bone.slice(4)}` as AutoMovieHumanoidBone;
  if (bone.startsWith("right"))
    return `left${bone.slice(5)}` as AutoMovieHumanoidBone;
  return bone;
}
