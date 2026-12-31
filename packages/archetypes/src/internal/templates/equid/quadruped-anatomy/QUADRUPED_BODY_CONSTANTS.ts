import type { AutoMovieArchetypeQuadrupedBody } from "../../../../templates/animals/AutoMovieArchetypeQuadrupedBody";
import { QUADRUPED_TAIL } from "./QUADRUPED_TAIL";

export const QUADRUPED_LIMBS: readonly AutoMovieArchetypeQuadrupedBody.Limb[] = [
  "leftFore",
  "rightFore",
  "leftHind",
  "rightHind",
];

export const QUADRUPED_BODY_TAIL: readonly ["tail", "tailMiddle", "tailTip"] = QUADRUPED_TAIL;

export const QUADRUPED_BONES: Readonly<
  Record<
    AutoMovieArchetypeQuadrupedBody.Limb,
    readonly [
      AutoMovieArchetypeQuadrupedBody.LimbBone,
      AutoMovieArchetypeQuadrupedBody.LimbBone,
      AutoMovieArchetypeQuadrupedBody.LimbBone,
      AutoMovieArchetypeQuadrupedBody.LimbBone,
    ]
  >
> = {
  leftFore: ["leftForeHumerus", "leftForeRadius", "leftForeCannon", "leftForePastern"],
  rightFore: ["rightForeHumerus", "rightForeRadius", "rightForeCannon", "rightForePastern"],
  leftHind: ["leftHindFemur", "leftHindTibia", "leftHindCannon", "leftHindPastern"],
  rightHind: ["rightHindFemur", "rightHindTibia", "rightHindCannon", "rightHindPastern"],
};

export const QUADRUPED_SCAPULA: Readonly<AutoMovieArchetypeQuadrupedBody.IScapula> = {
  length: 0.311,
  slope: 45,
  centre: { operator: "/", left: 1, right: 3 },
};
