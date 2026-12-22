import type { AutoMovieArchetypeShield } from "../../models/weapons/AutoMovieArchetypeShield";

/** Authored thickness of the board by kind, metres. */
export const SHIELD_BOARD: Readonly<Record<AutoMovieArchetypeShield.Kind, number>> = {
  buckler: 0.003,
  round: 0.008,
  strapped: 0.035,
};
