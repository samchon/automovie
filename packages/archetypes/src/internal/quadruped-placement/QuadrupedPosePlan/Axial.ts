import type { AutoMovieArchetypeQuadrupedBody } from "../../../animals/AutoMovieArchetypeQuadrupedBody";
import type { Bone } from "../../quadruped-anatomy/QuadrupedScapula";

/**
 * The existing axial bones whose carriage is independent of the solved limbs.
 */
export type Axial = Extract<
  AutoMovieArchetypeQuadrupedBody.Bone,
  "trunk" | "hindquarters" | "neck" | "head" | "tail" | Bone
>;
