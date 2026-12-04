import { AutoMovieArchetypeQuadrupedBody } from "../../../animals/AutoMovieArchetypeQuadrupedBody";

/**
 * A fore limb.
 */
export type Fore = Extract<
  AutoMovieArchetypeQuadrupedBody.Limb,
  `${string}Fore`
>;
