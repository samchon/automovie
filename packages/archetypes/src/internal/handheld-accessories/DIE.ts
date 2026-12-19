import type { AutoMovieArchetypeDie } from "../../models/props/equipment/AutoMovieArchetypeDie";

/**
 * A six-sided die: "Common dice are small cubes, most often 1.6 cm (0.63 in)
 * across" (English Wikipedia, Dice, read 2026-11-21). The mass is not read, so
 * it is a provisional estimate.
 */
export const DIE: Readonly<AutoMovieArchetypeDie.IDie> = {
  side: 0.016,
  mass: 0.005,
};
