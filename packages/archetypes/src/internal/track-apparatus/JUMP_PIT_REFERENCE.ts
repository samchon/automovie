import type { AutoMovieArchetypeJumpPit } from "../../models/sport/field/AutoMovieArchetypeJumpPit";

/**
 * What a jump pit measures where its author says nothing, metres, by event: the
 * deepest board the rule allows, and the men's take-off line of a triple jump
 * (`JUMP_PIT_RULES_SOURCE`).
 */
export const JUMP_PIT_REFERENCE = {
  longJump: { boardDepth: 0.1 },
  tripleJump: { boardDepth: 0.1, gap: 13 },
} as const satisfies Readonly<
  Record<
    AutoMovieArchetypeJumpPit.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeJumpPit.Dimension, number>>>
  >
>;
