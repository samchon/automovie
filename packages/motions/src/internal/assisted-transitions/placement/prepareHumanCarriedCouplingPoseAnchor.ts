import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

/**
 * The bone a region's place is carried by, as the coupling anchors on it: the
 * region's own bone, a trunk bone or a limb's (a drag's thigh).
 * Parameter body: The body.
 * Returns: The reader of the bone of a region.
 */
export function prepareHumanCarriedCouplingPoseAnchor(
  body: IAutoMovieMotionHumanBody,
): (name: AutoMovieHumanoidRegion) => AutoMovieHumanoidBone {
  const regions: IAutoMovieMotionHumanBody["surfaces"]["regions"] =
    body.surfaces.regions;
  return (name: AutoMovieHumanoidRegion): AutoMovieHumanoidBone =>
    regions[name].bone;
}
