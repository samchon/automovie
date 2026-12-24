import type { AutoMovieArchetypeDeck } from "../../models/vehicles/water/AutoMovieArchetypeDeck";

/**
 * The guardrail a deck takes where its author states none: the lightest and most
 * open one that ISO 5480 allows, each size at the limit of `DECK_RULES`.
 */
export const DECK_GUARD: Readonly<
  Record<AutoMovieArchetypeDeck.DrawnDimension, number>
> = {
  height: 1,
  toprail: 0.034,
  wall: 0.0026,
  rail: 0.019,
  lowest: 0.23,
  opening: 0.38,
  spacing: 1.5,
  breadth: 0.06,
  thickness: 0.015,
};
