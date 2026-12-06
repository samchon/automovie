import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { QUADRUPED_SCAPULA_BONES } from "../quadruped-anatomy/QUADRUPED_SCAPULA_BONES";

/**
 * The shared quadruped tree's parent of a bone, as
 * `AutoMovieArchetypeQuadrupedSkeleton.prepareOf` builds it.
 */
export function parentEquineSwimPose(
  bone: AutoMovieArchetypeQuadrupedBody.Bone,
): AutoMovieArchetypeQuadrupedBody.Bone | null {
  if (bone === "trunk") return null;
  if (bone === "hindquarters" || bone === "neck") return "trunk";
  if (bone === "head") return "neck";
  if (bone === "tail") return "hindquarters";
  if (bone === "leftForeScapula" || bone === "rightForeScapula") return "trunk";
  for (const limb of AutoMovieArchetypeQuadrupedBody.LIMBS) {
    const chain: readonly AutoMovieArchetypeQuadrupedBody.Bone[] =
      AutoMovieArchetypeQuadrupedBody.BONES[limb];
    const index: number = chain.indexOf(bone);
    if (index > 0) return chain[index - 1]!;
    if (index === 0)
      return limb === "leftFore" || limb === "rightFore"
        ? QUADRUPED_SCAPULA_BONES[limb]
        : "hindquarters";
  }
  throw new RangeError(`Unknown quadruped bone ${bone}`);
}
