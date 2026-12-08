import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * The joint angles of the whole body a fit moves: the trunk, the neck, the
 * head and the four limbs, each a bone and its axis (flexion, abduction,
 * twist). The trunk is the spine and the chest: the polygon man's rig carries
 * spine, chest and neck and no `upperChest`, which the range table lists for
 * rigs that have one, so it is not a variable here.
 */
export const HUMAN_FIT_ANGLES: readonly (readonly [
  AutoMovieHumanoidBone,
  0 | 1 | 2,
])[] = [
  ["spine", 0],
  ["spine", 1],
  ["spine", 2],
  ["chest", 0],
  ["chest", 1],
  ["neck", 0],
  ["neck", 1],
  ["head", 0],
  ["leftUpperLeg", 0],
  ["leftUpperLeg", 1],
  ["leftUpperLeg", 2],
  ["leftLowerLeg", 0],
  ["leftFoot", 0],
  ["leftFoot", 1],
  ["leftToes", 0],
  ["leftUpperArm", 0],
  ["leftUpperArm", 1],
  ["leftUpperArm", 2],
  ["leftLowerArm", 0],
  ["leftHand", 0],
  ["leftHand", 1],
  ["rightUpperLeg", 0],
  ["rightUpperLeg", 1],
  ["rightUpperLeg", 2],
  ["rightLowerLeg", 0],
  ["rightFoot", 0],
  ["rightFoot", 1],
  ["rightToes", 0],
  ["rightUpperArm", 0],
  ["rightUpperArm", 1],
  ["rightUpperArm", 2],
  ["rightLowerArm", 0],
  ["rightHand", 0],
  ["rightHand", 1],
];
