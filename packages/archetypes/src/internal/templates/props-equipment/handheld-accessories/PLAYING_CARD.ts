import { AutoMovieArchetypeUnits } from "../../../../primitives/physics/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypePlayingCard } from "../../../../templates/props/AutoMovieArchetypePlayingCard";

/**
 * A poker-size playing card: 3쩍 횞 2쩍 in, Bicycle's poker deck listed as 88 횞 63
 * mm (English Wikipedia, Standard 52-card deck, card-size table, read
 * 2026-11-21).
 */
export const PLAYING_CARD: Readonly<Pick<AutoMovieArchetypePlayingCard.ICard, "width" | "length">> = {
  width: 2.5 * AutoMovieArchetypeUnits.INCH,
  length: 3.5 * AutoMovieArchetypeUnits.INCH,
};
