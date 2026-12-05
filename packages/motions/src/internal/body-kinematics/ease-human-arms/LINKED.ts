import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * The arm links, eased on their own joints' arcs (`blendHumanJoint`); the
 * digits are eased angle by angle, as a trajectory plays them.
 */
export const LINKED: Readonly<Partial<Record<AutoMovieHumanoidBone, true>>> = {
  leftUpperArm: true,
  leftLowerArm: true,
  leftHand: true,
  rightUpperArm: true,
  rightLowerArm: true,
  rightHand: true,
};
