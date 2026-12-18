import type { AutoMovieArchetypeShield } from "../../models/weapons/AutoMovieArchetypeShield";

/** The board's thickness, metres, by kind; estimates. */
export const SHIELD_BOARD: Readonly<Record<AutoMovieArchetypeShield.Kind, number>> = {
  buckler: 0.003,
  round: 0.008,
  strapped: 0.035,
};
