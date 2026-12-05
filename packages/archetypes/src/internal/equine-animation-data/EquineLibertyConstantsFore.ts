import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";

/**
 * A fore limb.
 */
export type EquineLibertyConstantsFore = Extract<
  AutoMovieArchetypeQuadrupedBody.Limb,
  `${string}Fore`
>;
