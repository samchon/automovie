import type {
  AutoMovieHumanJointName,
  AutoMovieHumanoidBone,
} from "@automovie/interface";

/**
 * The anatomical joints that have no channel of their own, with the bone whose
 * channel moves them. `null` moves with whatever carries the joint before it.
 */
export const HUMAN_RIDING_JOINTS: Readonly<Record<
  Exclude<AutoMovieHumanJointName, AutoMovieHumanoidBone>,
  AutoMovieHumanoidBone | null
>> = {
  atlas: null,
  leftScapula: null,
  rightScapula: null,
  leftSubtalar: null,
  rightSubtalar: null,
  leftMidfoot: null,
  rightMidfoot: null,
  leftHalluxProximal: "leftToes",
  leftHalluxDistal: "leftToes",
  leftToe2Proximal: "leftToes",
  leftToe2Intermediate: "leftToes",
  leftToe2Distal: "leftToes",
  leftToe3Proximal: "leftToes",
  leftToe3Intermediate: "leftToes",
  leftToe3Distal: "leftToes",
  leftToe4Proximal: "leftToes",
  leftToe4Intermediate: "leftToes",
  leftToe4Distal: "leftToes",
  leftToe5Proximal: "leftToes",
  leftToe5Intermediate: "leftToes",
  leftToe5Distal: "leftToes",
  rightHalluxProximal: "rightToes",
  rightHalluxDistal: "rightToes",
  rightToe2Proximal: "rightToes",
  rightToe2Intermediate: "rightToes",
  rightToe2Distal: "rightToes",
  rightToe3Proximal: "rightToes",
  rightToe3Intermediate: "rightToes",
  rightToe3Distal: "rightToes",
  rightToe4Proximal: "rightToes",
  rightToe4Intermediate: "rightToes",
  rightToe4Distal: "rightToes",
  rightToe5Proximal: "rightToes",
  rightToe5Intermediate: "rightToes",
  rightToe5Distal: "rightToes",
};
