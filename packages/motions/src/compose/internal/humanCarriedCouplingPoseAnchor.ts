import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

/*
 * The bone a region's place is carried by, as the coupling anchors on it: the
 * region's own bone, a trunk bone or a limb's (a drag's thigh).
 * Parameter body: The body.
 * Parameter name: The region.
 * Returns: The bone.
 */
export function humanCarriedCouplingPoseAnchor(
  body: IAutoMovieMotionHumanBody,
  name: AutoMovieHumanoidRegion,
): AutoMovieHumanoidBone {
  return body.surfaces.regions[name].bone;
}
