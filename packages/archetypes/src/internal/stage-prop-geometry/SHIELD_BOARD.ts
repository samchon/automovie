import type { AutoMovieArchetypeShield } from "../../models/weapons/AutoMovieArchetypeShield";

/**
 * Authored thickness of the board by kind, metres. The buckler's is about what
 * the weights of the Wallace Collection's two leave a steel disc of their
 * diameters: 1.1 mm for A315 and 0.9 mm for A316 beside a boss and a grip.
 */
export const SHIELD_BOARD = {
  buckler: 0.001,
  round: 0.008,
  strapped: 0.035,
} as const satisfies Readonly<Record<AutoMovieArchetypeShield.Kind, number>>;
