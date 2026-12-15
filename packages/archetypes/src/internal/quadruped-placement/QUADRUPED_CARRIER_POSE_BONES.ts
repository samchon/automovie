import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { QUADRUPED_SKELETON_BONES } from "../quadruped-anatomy/QUADRUPED_SKELETON_BONES";

/**
 * Each skeleton bone at its own part identity, so a bone part names the bone
 * that carries it.
 */
export const QUADRUPED_CARRIER_POSE_BONES: ReadonlyMap<
  string,
  AutoMovieArchetypeQuadrupedBody.Bone
> = new Map(
  QUADRUPED_SKELETON_BONES.map(
    (
      bone: AutoMovieArchetypeQuadrupedBody.Bone,
    ): [string, AutoMovieArchetypeQuadrupedBody.Bone] => [bone, bone],
  ),
);
