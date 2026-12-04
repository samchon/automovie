import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";

import type { IAutoMovieArticulatedRig, IAutoMovieTransform } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";

import { BONES as QUADRUPED_SCAPULA_BONES } from "./QuadrupedScapula";

import { prepareQuadrupedFrames } from "../quadruped-placement/prepareQuadrupedFrames";

import { AutoMovieArchetypeQuadrupedSkeleton } from "../../animals/AutoMovieArchetypeQuadrupedSkeleton";

/** Read the built links into the shared generic rig representation. */
export function prepareOfQuadrupedSkeletonArchetype(
  source: Pick<AutoMovieArchetype, "parts">,
): (
  animal: Pick<AutoMovieArchetype, "id" | "archetype" | "record" | "parts">,
) => IAutoMovieArticulatedRig<AutoMovieArchetypeQuadrupedBody.Bone> {
  const framesOf: ReturnType<typeof prepareQuadrupedFrames> =
    prepareQuadrupedFrames(source, AutoMovieArchetypeQuadrupedSkeleton.BONES);
  const axes: IAutoMovieTransform = AutoMovieArchetypeFrame.upright({
    x: 0,
    y: 0,
    z: 0,
  });
  const parents: (AutoMovieArchetypeQuadrupedBody.Bone | null)[] = AutoMovieArchetypeQuadrupedSkeleton.BONES.map(
    () => null,
  );
  parents[AutoMovieArchetypeQuadrupedSkeleton.INDEX.hindquarters] = "trunk";
  parents[AutoMovieArchetypeQuadrupedSkeleton.INDEX.neck] = "trunk";
  parents[AutoMovieArchetypeQuadrupedSkeleton.INDEX.head] = "neck";
  parents[AutoMovieArchetypeQuadrupedSkeleton.INDEX.tail] = "hindquarters";
  parents[AutoMovieArchetypeQuadrupedSkeleton.INDEX.leftForeScapula] = "trunk";
  parents[AutoMovieArchetypeQuadrupedSkeleton.INDEX.rightForeScapula] = "trunk";
  for (const limb of AutoMovieArchetypeQuadrupedBody.LIMBS) {
    const chain: readonly AutoMovieArchetypeQuadrupedBody.Bone[] =
      AutoMovieArchetypeQuadrupedBody.BONES[limb];
    for (let index: number = 0; index < chain.length; index++)
      parents[AutoMovieArchetypeQuadrupedSkeleton.INDEX[chain[index]!]] =
        index === 0
          ? limb === "leftFore" || limb === "rightFore"
            ? QUADRUPED_SCAPULA_BONES[limb]
            : "hindquarters"
          : chain[index - 1]!;
  }
  const bones: readonly AutoMovieArchetypeQuadrupedBody.Bone[] = [
    "trunk",
    "hindquarters",
    "neck",
    "head",
    "tail",
    ...Object.values(QUADRUPED_SCAPULA_BONES),
    ...AutoMovieArchetypeQuadrupedBody.LIMBS.flatMap(
      (limb: AutoMovieArchetypeQuadrupedBody.Limb): AutoMovieArchetypeQuadrupedBody.Bone[] =>
        [...AutoMovieArchetypeQuadrupedBody.BONES[limb]],
    ),
  ];
  return (animal): IAutoMovieArticulatedRig<AutoMovieArchetypeQuadrupedBody.Bone> => {
    const frames: readonly IAutoMovieTransform[] = framesOf(animal);
    const inverses: readonly IAutoMovieTransform["rotation"][] = frames.map(
      (frame: IAutoMovieTransform): IAutoMovieTransform["rotation"] =>
        AutoMovieEngineQuaternion.inverse(frame.rotation),
    );
    return {
      id: `${animal.id}/quadruped`,
      bones: bones.map(
        (bone: AutoMovieArchetypeQuadrupedBody.Bone): IAutoMovieArticulatedRig<AutoMovieArchetypeQuadrupedBody.Bone>["bones"][number] => {
          const parent: AutoMovieArchetypeQuadrupedBody.Bone | null = parents[AutoMovieArchetypeQuadrupedSkeleton.INDEX[bone]]!;
          const frame: IAutoMovieTransform = frames[AutoMovieArchetypeQuadrupedSkeleton.INDEX[bone]]!;
          const base: IAutoMovieTransform = parent === null ? axes : frames[AutoMovieArchetypeQuadrupedSkeleton.INDEX[parent]]!;
          const inverse: IAutoMovieTransform["rotation"] = parent === null ? axes.rotation : inverses[AutoMovieArchetypeQuadrupedSkeleton.INDEX[parent]]!;
          return {
            bone,
            parent,
            rest: {
              translation: AutoMovieEngineQuaternion.rotateVector(
                inverse,
                AutoMovieEngineVector3.subtract(frame.translation, base.translation),
              ),
              rotation: AutoMovieEngineQuaternion.multiply(inverse, frame.rotation),
              scale: { ...frame.scale },
            },
            joint: {
              type: "spherical",
              axes: {
                flexion: { x: 1, y: 0, z: 0 },
                abduction: { x: 0, y: 0, z: 1 },
                twist: { x: 0, y: 1, z: 0 },
              },
              // The anatomical limits are not measured yet.
              limit: { type: "free" },
            },
          };
        },
      ),
    };
  };
}
