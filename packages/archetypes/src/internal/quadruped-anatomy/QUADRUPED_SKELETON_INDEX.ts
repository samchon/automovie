import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { QUADRUPED_SKELETON_BONES } from "./QUADRUPED_SKELETON_BONES";

/**
 * Each bone's place in the skeleton's parent-first order.
 */
export const QUADRUPED_SKELETON_INDEX: Readonly<Record<AutoMovieArchetypeQuadrupedBody.Bone, number>> =
  Object.fromEntries(
    QUADRUPED_SKELETON_BONES.map(
      (
        bone: AutoMovieArchetypeQuadrupedBody.Bone,
        index: number,
      ): [AutoMovieArchetypeQuadrupedBody.Bone, number] => [
        bone,
        index,
      ],
    ),
  ) as Record<AutoMovieArchetypeQuadrupedBody.Bone, number>;
