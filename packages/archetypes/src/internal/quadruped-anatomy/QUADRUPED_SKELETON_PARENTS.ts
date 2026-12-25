import { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { QUADRUPED_LIMB_PLACES } from "./QUADRUPED_LIMB_PLACES";

/**
 * Each bone's parent in the quadruped skeleton, none for the trunk, every bone
 * after its parent: the hindquarters and the neck hang from the trunk, the head
 * from the neck, the jaw, the lip and the ears from the head, each caudal bar
 * from the one before it (the first from the hindquarters), each limb's
 * uppermost bone from its shoulder blade or from the bone of the body that
 * `QUADRUPED_LIMB_PLACES` names, and every other limb bone from the one above it.
 */
export const QUADRUPED_SKELETON_PARENTS: Readonly<
  Record<AutoMovieArchetypeQuadrupedBody.Bone, AutoMovieArchetypeQuadrupedBody.Bone | null>
> = Object.fromEntries([
  ["trunk", null],
  ["hindquarters", "trunk"],
  ["neck", "trunk"],
  ["head", "neck"],
  ...AutoMovieArchetypeQuadrupedBody.FACE.map(
    (
      bone: AutoMovieArchetypeQuadrupedBody.Bone,
    ): [AutoMovieArchetypeQuadrupedBody.Bone, AutoMovieArchetypeQuadrupedBody.Bone] => [bone, "head"],
  ),
  ...AutoMovieArchetypeQuadrupedBody.TAIL.map(
    (
      bone: AutoMovieArchetypeQuadrupedBody.Bone,
      index: number,
    ): [AutoMovieArchetypeQuadrupedBody.Bone, AutoMovieArchetypeQuadrupedBody.Bone] => [
      bone,
      index === 0 ? "hindquarters" : AutoMovieArchetypeQuadrupedBody.TAIL[index - 1]!,
    ],
  ),
  ...AutoMovieArchetypeQuadrupedBody.LIMBS.flatMap(
    (
      limb: AutoMovieArchetypeQuadrupedBody.Limb,
    ): [AutoMovieArchetypeQuadrupedBody.Bone, AutoMovieArchetypeQuadrupedBody.Bone][] => {
      const { body, blade } = QUADRUPED_LIMB_PLACES[limb];
      const chain: readonly AutoMovieArchetypeQuadrupedBody.Bone[] = [
        ...(blade === null ? [] : [blade]),
        ...AutoMovieArchetypeQuadrupedBody.BONES[limb],
      ];
      return chain.map((bone, index) => [bone, index === 0 ? body : chain[index - 1]!]);
    },
  ),
]) as Record<AutoMovieArchetypeQuadrupedBody.Bone, AutoMovieArchetypeQuadrupedBody.Bone | null>;
