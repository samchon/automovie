import type { AutoMovieArchetypePlayingCard } from "../../models/props/equipment/AutoMovieArchetypePlayingCard";

/**
 * A poker-size playing card: 3½ × 2½ in, Bicycle's poker deck listed as 88 × 63
 * mm (English Wikipedia, Standard 52-card deck, card-size table, read
 * 2026-11-21).
 */
export const PLAYING_CARD: Readonly<Pick<AutoMovieArchetypePlayingCard.ICard, "width" | "length">> = {
  width: 2.5 * 0.0254,
  length: 3.5 * 0.0254,
};
