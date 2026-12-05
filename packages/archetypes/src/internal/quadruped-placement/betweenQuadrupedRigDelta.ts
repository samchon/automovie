import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieTransform } from "@automovie/interface";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedSkeleton } from "../../animals/AutoMovieArchetypeQuadrupedSkeleton";
import { QUADRUPED_SCAPULA_BONES } from "../quadruped-anatomy/QUADRUPED_SCAPULA_BONES";

import { rigidQuadrupedRigDelta } from "./rigidQuadrupedRigDelta";

/*
 * Internal shared rigid-frame admission and carrier delta arithmetic.
 */
/**
 * Compute one admitted carrier delta per bone.
 * Parameter neutral: Complete neutral world frames of the source rig, each at
 * its bone's place in AutoMovieArchetypeQuadrupedSkeleton.BONES.
 * Parameter current: Complete current world frames of that same rig, placed
 * alike.
 * Returns: Fresh rigid maps from original coordinates to current coordinates,
 * placed alike.
 * For incomplete/unknown vocabularies, invalid rigid
 * frames or unrepresentable derived translations.
 */
export function betweenQuadrupedRigDelta(
  neutral: readonly (IAutoMovieTransform | undefined)[],
  current: readonly (IAutoMovieTransform | undefined)[],
): readonly (AutoMovieArchetypeFrame.IMotion | undefined)[] {
  if (
    neutral.length !== BONES.length ||
    current.length !== BONES.length ||
    BONES.some(
      (bone: AutoMovieArchetypeQuadrupedBody.Bone): boolean =>
        neutral[AutoMovieArchetypeQuadrupedSkeleton.INDEX[bone]] ===
          undefined ||
        current[AutoMovieArchetypeQuadrupedSkeleton.INDEX[bone]] ===
          undefined,
    )
  )
    throw new RangeError(
      "Quadruped deltas require both complete actual FK states",
    );
  const deltas: AutoMovieArchetypeFrame.IMotion[] = [];
  for (const bone of BONES) {
    const old: IAutoMovieTransform =
      neutral[AutoMovieArchetypeQuadrupedSkeleton.INDEX[bone]]!;
    const now: IAutoMovieTransform =
      current[AutoMovieArchetypeQuadrupedSkeleton.INDEX[bone]]!;
    rigidQuadrupedRigDelta(old, bone);
    rigidQuadrupedRigDelta(now, bone);
    const rotation: IAutoMovieTransform["rotation"] =
      AutoMovieEngineQuaternion.multiply(
        now.rotation,
        AutoMovieEngineQuaternion.inverse(old.rotation),
      );
    const translation: IAutoMovieTransform["translation"] =
      AutoMovieEngineVector3.subtract(
        now.translation,
        AutoMovieEngineQuaternion.rotateVector(rotation, old.translation),
      );
    deltas[AutoMovieArchetypeQuadrupedSkeleton.INDEX[bone]] = {
      rotation,
      translation,
    };
  }
  return deltas;
}

/**
 * The closed rigid vocabulary; no body or species is reconstructed.
 */
const BONES: readonly AutoMovieArchetypeQuadrupedBody.Bone[] = [
  "trunk",
  "hindquarters",
  "neck",
  "head",
  "tail",
  ...Object.values(QUADRUPED_SCAPULA_BONES),
  ...AutoMovieArchetypeQuadrupedBody.LIMBS.flatMap(
    (
      limb: AutoMovieArchetypeQuadrupedBody.Limb,
    ): AutoMovieArchetypeQuadrupedBody.Bone[] => [
      ...AutoMovieArchetypeQuadrupedBody.BONES[limb],
    ],
  ),
];
