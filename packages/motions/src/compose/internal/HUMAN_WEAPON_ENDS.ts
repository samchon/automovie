import type { AutoMovieHumanLimb, AutoMovieHumanoidBone } from "@automovie/interface";

/*
 * Fixed demanded limb outputs; FK still admits all joints and computes every
 * required ancestor.
 */
export const HUMAN_WEAPON_ENDS: Readonly<
  Record<AutoMovieHumanLimb, ReadonlySet<AutoMovieHumanoidBone>>
> = {
  leftArm: new Set<AutoMovieHumanoidBone>([
    "leftUpperArm",
    "leftLowerArm",
    "leftHand",
  ]),
  rightArm: new Set<AutoMovieHumanoidBone>([
    "rightUpperArm",
    "rightLowerArm",
    "rightHand",
  ]),
  leftLeg: new Set<AutoMovieHumanoidBone>([
    "leftUpperLeg",
    "leftLowerLeg",
    "leftFoot",
  ]),
  rightLeg: new Set<AutoMovieHumanoidBone>([
    "rightUpperLeg",
    "rightLowerLeg",
    "rightFoot",
  ]),
};
