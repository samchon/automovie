import { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";

/**
 * A fore limb.
 */
export type EquineLibertyConstantsFore = Extract<
  AutoMovieArchetypeQuadrupedBody.Limb,
  `${string}Fore`
>;
