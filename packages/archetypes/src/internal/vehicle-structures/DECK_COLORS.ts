import type { AutoMovieArchetypeDeck } from "../../models/vehicles/water/AutoMovieArchetypeDeck";

/** The paint of a deck's plate and of its guardrails. */
export const DECK_COLORS: Readonly<Record<AutoMovieArchetypeDeck.Colored, string>> = {
  plate: "#7a6f62",
  guard: "#d9d4c7",
};
