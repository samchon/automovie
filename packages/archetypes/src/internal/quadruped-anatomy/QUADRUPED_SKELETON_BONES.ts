import type { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { QUADRUPED_SKELETON_PARENTS } from "./QUADRUPED_SKELETON_PARENTS";

/** Every bone of the quadruped's rigid skeleton, each after its parent. */
export const QUADRUPED_SKELETON_BONES: readonly AutoMovieArchetypeQuadrupedBody.Bone[] =
  Object.keys(
    QUADRUPED_SKELETON_PARENTS,
  ) as AutoMovieArchetypeQuadrupedBody.Bone[];
