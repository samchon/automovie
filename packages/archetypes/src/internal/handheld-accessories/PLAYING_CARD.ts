import type { AutoMovieArchetypePlayingCard } from "../../models/props/equipment/AutoMovieArchetypePlayingCard";

/**
 * A poker-size playing card: 3½ × 2½ in, Bicycle's poker deck listed as 88 × 63
 * mm (English Wikipedia, Standard 52-card deck, card-size table, read
 * 2026-11-21). The board's thickness and the card's mass are not read, so they
 * are provisional estimates.
 */
export const PLAYING_CARD: Readonly<AutoMovieArchetypePlayingCard.ICard> = {
  width: 2.5 * 0.0254,
  length: 3.5 * 0.0254,
  thickness: 0.0003,
  mass: 0.0018,
};
