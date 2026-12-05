import type { AutoMovieArchetypeJumpRope } from "../../gym/AutoMovieArchetypeJumpRope";

/**
 * One read cable's or handle's figures, metres.
 */
export type JumpRopeFigures = Readonly<
  Partial<Record<AutoMovieArchetypeJumpRope.Dimension, number>>
>;
