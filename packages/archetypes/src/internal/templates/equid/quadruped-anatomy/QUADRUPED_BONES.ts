import type { AutoMovieArchetypeQuadrupedBody } from "../../../../templates/animals/AutoMovieArchetypeQuadrupedBody";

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
