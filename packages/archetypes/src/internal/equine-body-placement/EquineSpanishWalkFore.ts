import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";

/** A fore limb, the limb the Spanish walk raises. */
export type EquineSpanishWalkFore = Extract<
  AutoMovieArchetypeQuadrupedBody.Limb,
  `${string}Fore`
>;
