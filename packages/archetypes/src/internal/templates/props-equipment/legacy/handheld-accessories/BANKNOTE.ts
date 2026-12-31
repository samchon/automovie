import type { AutoMovieArchetypeBanknote } from "../../../../../templates/props/AutoMovieArchetypeBanknote";

/**
 * The note made when no size is given, a United States banknote: "6.14 length ×
 * 2.61 width × 0.0043 in thickness =
 * 156 × 66.3 × 0.11 mm" and "Approx. 1 g" (English Wikipedia, United States
 * one-dollar bill, read 2026-11-21).
 */
export const BANKNOTE: Readonly<AutoMovieArchetypeBanknote.INote> = {
  length: 0.156,
  width: 0.0663,
  thickness: 0.00011,
  mass: 0.001,
};
