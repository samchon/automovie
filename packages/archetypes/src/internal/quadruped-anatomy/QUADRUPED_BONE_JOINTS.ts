import type { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { QuadrupedJoint } from "./QuadrupedJoint";

/**
 * The joint that moves each bone, and the side it lies on: `1` on the left and
 * in the middle, `-1` on the right, whose ranges mirror the left's.
 */
export const QUADRUPED_BONE_JOINTS: Readonly<
  Record<
    Exclude<AutoMovieArchetypeQuadrupedBody.Bone, "trunk">,
    readonly [joint: Exclude<QuadrupedJoint, "hangingEar">, across: 1 | -1]
  >
> = {
  hindquarters: ["loin", 1],
  neck: ["neck", 1],
  head: ["head", 1],
  jaw: ["jaw", 1],
  lip: ["lip", 1],
  leftEar: ["ear", 1],
  rightEar: ["ear", -1],
  tail: ["tail", 1],
  tailMiddle: ["tail", 1],
  tailTip: ["tail", 1],
  leftForeScapula: ["scapula", 1],
  leftForeHumerus: ["shoulder", 1],
  leftForeRadius: ["elbow", 1],
  leftForeCannon: ["carpus", 1],
  leftForePastern: ["foreFetlock", 1],
  rightForeScapula: ["scapula", -1],
  rightForeHumerus: ["shoulder", -1],
  rightForeRadius: ["elbow", -1],
  rightForeCannon: ["carpus", -1],
  rightForePastern: ["foreFetlock", -1],
  leftHindFemur: ["hip", 1],
  leftHindTibia: ["stifle", 1],
  leftHindCannon: ["tarsus", 1],
  leftHindPastern: ["hindFetlock", 1],
  rightHindFemur: ["hip", -1],
  rightHindTibia: ["stifle", -1],
  rightHindCannon: ["tarsus", -1],
  rightHindPastern: ["hindFetlock", -1],
};
