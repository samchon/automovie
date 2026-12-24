import type { AutoMovieArchetypeJumpPit } from "../../models/sport/field/AutoMovieArchetypeJumpPit";

/**
 * What a jump pit measures where its author says nothing, metres, by event: the
 * deepest board the rule allows, and the men's take-off line of a triple jump
 * (`JUMP_PIT_RULES_SOURCE`). An author's own pit states all of its sizes.
 */
export const JUMP_PIT_REFERENCE = {
  longJump: { boardDepth: 0.1 },
  tripleJump: { boardDepth: 0.1, gap: 13 },
  specimen: {},
} as const satisfies Readonly<
  Record<
    AutoMovieArchetypeJumpPit.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeJumpPit.Dimension, number>>>
  >
>;
