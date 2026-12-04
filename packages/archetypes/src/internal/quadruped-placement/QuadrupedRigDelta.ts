import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieTransform } from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedSkeleton } from "../../animals/AutoMovieArchetypeQuadrupedSkeleton";
import { QuadrupedScapula } from "../quadruped-anatomy/QuadrupedScapula";

/*
 * Internal shared rigid-frame admission and carrier delta arithmetic.
 */
export namespace QuadrupedRigDelta {
  /*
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
  export function between(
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
      rigid(old, bone);
      rigid(now, bone);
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

  /*
   * Move one part/contact frame by its explicit carrier.
   * Parameter frame: Original rigid frame in source-model metres.
   * Parameter bone: The explicitly declared carrier; undefined is refused.
   * Parameter deltas: The complete admitted carrier maps, each at its bone's
   * place in AutoMovieArchetypeQuadrupedSkeleton.BONES.
   * Parameter id: Source part/contact identity retained in a refusal.
   * Returns: A new current rigid frame without retaining or changing its input.
   * For missing carriers or invalid/unrepresentable
   * frames.
   */
  export function move(
    frame: IAutoMovieTransform,
    bone: AutoMovieArchetypeQuadrupedBody.Bone | undefined,
    deltas: readonly (AutoMovieArchetypeFrame.IMotion | undefined)[],
    id: string,
  ): IAutoMovieTransform {
    rigid(frame, id);
    const delta: AutoMovieArchetypeFrame.IMotion | undefined =
      bone === undefined
        ? undefined
        : deltas[AutoMovieArchetypeQuadrupedSkeleton.INDEX[bone]];
    if (delta === undefined)
      throw new RangeError(`Missing quadruped carrier for ${id}`);
    const current: IAutoMovieTransform = AutoMovieArchetypeFrame.move(
      delta,
      frame,
    );
    rigid(current, id);
    return current;
  }

  /*
   * Rigid maps cannot ignore scale or a non-unit rotation.
   */
  function rigid(frame: IAutoMovieTransform, id: string): void {
    for (const axis of ["x", "y", "z"] as const)
      if (frame.scale[axis] !== 1)
        throw new RangeError(`Quadruped ${id} requires a unit-scale frame`);
    const q: IAutoMovieTransform["rotation"] = frame.rotation;
    const length: number = Math.hypot(q.x, q.y, q.z, q.w);
    if (Math.abs(length - 1) > 64 * Number.EPSILON)
      throw new RangeError(`Quadruped ${id} requires a unit rotation`);
  }
}

/*
 * The closed rigid vocabulary; no body or species is reconstructed.
 */
const BONES: readonly AutoMovieArchetypeQuadrupedBody.Bone[] = [
  "trunk",
  "hindquarters",
  "neck",
  "head",
  "tail",
  ...Object.values(QuadrupedScapula.BONES),
  ...AutoMovieArchetypeQuadrupedBody.LIMBS.flatMap(
    (
      limb: AutoMovieArchetypeQuadrupedBody.Limb,
    ): AutoMovieArchetypeQuadrupedBody.Bone[] => [
      ...AutoMovieArchetypeQuadrupedBody.BONES[limb],
    ],
  ),
];
