import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";

/**
 * Every bone of the quadruped's rigid skeleton, parent first: the order its
 * frames and joints are listed in.
 */
export const QUADRUPED_SKELETON_BONES: readonly AutoMovieArchetypeQuadrupedBody.Bone[] = [
  "trunk",
  "hindquarters",
  "neck",
  "leftForeScapula",
  "rightForeScapula",
  "tail",
  "leftHindFemur",
  "rightHindFemur",
  "head",
  "leftForeHumerus",
  "rightForeHumerus",
  "leftHindTibia",
  "rightHindTibia",
  "leftForeRadius",
  "rightForeRadius",
  "leftHindCannon",
  "rightHindCannon",
  "leftForeCannon",
  "rightForeCannon",
  "leftHindPastern",
  "rightHindPastern",
  "leftForePastern",
  "rightForePastern",
];
