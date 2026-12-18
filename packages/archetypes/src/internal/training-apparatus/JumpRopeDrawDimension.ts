import type { AutoMovieArchetypeJumpRope } from "../../models/gym/AutoMovieArchetypeJumpRope";

/** A skipping rope's dimensions with those of its staged loop. */
export type JumpRopeDrawDimension =
  | AutoMovieArchetypeJumpRope.Dimension
  | keyof AutoMovieArchetypeJumpRope.ISwing;
